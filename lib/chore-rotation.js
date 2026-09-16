import { ObjectId } from "mongodb";

import { db } from "./db.js";
import { houseUsersCollectionName } from "./house-users.js";
import { preserveChoreCompletions } from "./member-activity-history.js";
import { applyRatingToUser } from "./user-ratings.js";
import {
  advanceChoreDeadline,
  getChorePeriodStart,
  getOverdueChoreRatingEventId,
  isOverdueUnfinishedChore,
} from "./utils/chore-schedule.js";

const clearedCompletionFields = [
  "completionRating",
  "completionReviewMessage",
  "declineReason",
  "ratingApplicationId",
  "reviewedAt",
  "reviewedBy",
  "submittedAt",
];
const rotatedChoreFields = [
  "deadline",
  "imageurl",
  "status",
  "user",
  ...clearedCompletionFields,
];

function createRollbackUpdate(chore) {
  const fieldsToRestore = {};
  const fieldsToRemove = { assignmentRotationId: "" };

  for (const fieldName of rotatedChoreFields) {
    if (Object.hasOwn(chore, fieldName)) {
      fieldsToRestore[fieldName] = chore[fieldName];
    } else {
      fieldsToRemove[fieldName] = "";
    }
  }

  return {
    $set: fieldsToRestore,
    $unset: fieldsToRemove,
  };
}

async function rollbackRotatedChores({ chores, householdId, rotationId }) {
  const changedChores = await db
    .collection("chores")
    .find(
      {
        householdId,
        assignmentRotationId: rotationId,
      },
      { projection: { _id: 1 } },
    )
    .toArray();
  const changedChoreIds = new Set(
    changedChores.map((chore) => chore._id.toHexString()),
  );
  const rollbackOperations = chores
    .filter((chore) => changedChoreIds.has(chore._id.toHexString()))
    .map((chore) => ({
      updateOne: {
        filter: {
          _id: chore._id,
          householdId,
          assignmentRotationId: rotationId,
        },
        update: createRollbackUpdate(chore),
      },
    }));

  if (!rollbackOperations.length) {
    return true;
  }

  const rollback = await db
    .collection("chores")
    .bulkWrite(rollbackOperations, { ordered: false });

  return rollback.matchedCount === rollbackOperations.length;
}

async function restoreRotationReservation({
  household,
  householdObjectId,
  lastRotation,
  now,
  rotationField,
}) {
  const previousRotationWasStored = Object.hasOwn(
    household.choreAssignmentsRotatedAt || {},
    rotationField.split(".").at(-1),
  );
  const rollback = previousRotationWasStored
    ? { $set: { [rotationField]: lastRotation } }
    : { $unset: { [rotationField]: "" } };
  const result = await db.collection("households").updateOne(
    {
      _id: householdObjectId,
      [rotationField]: now,
    },
    rollback,
  );

  return result.modifiedCount === 1;
}

// Teacher: 담당 교대가 예약 → 여러 할 일 갱신 → 실패 복원 → 표시 제거로 나뉩니다. AI에게 각 단계의 입력·DB 변경·반환 status를 표로 정리하게 하고, 수업 수준의 순차 반복문으로 먼저 실행 흐름을 이해해 보기.
async function applyOverdueChoreRatings({ chores, householdId, now }) {
  const overdueChores = chores.filter((chore) =>
    isOverdueUnfinishedChore(chore, now),
  );

  for (const chore of overdueChores) {
    const eventId = getOverdueChoreRatingEventId(
      chore._id.toHexString(),
      chore.deadline,
    );
    const updatedRating = await applyRatingToUser({
      eventId,
      householdId,
      points: 1,
      userId: chore.user,
    });

    if (updatedRating === null || updatedRating === undefined) {
      throw new Error(
        `The overdue rating for chore ${chore._id.toHexString()} could not be applied.`,
      );
    }
  }
}

export async function rotateChoreAssignments({
  choreType,
  household,
  householdId,
  householdObjectId,
  now = new Date(),
}) {
  const [members, chores] = await Promise.all([
    db
      .collection(houseUsersCollectionName)
      .find(
        { householdId, participatesAsMember: { $ne: false } },
        { projection: { createdAt: 1, userId: 1 } },
      )
      .sort({ createdAt: 1, _id: 1 })
      .toArray(),
    db
      .collection("chores")
      .find({ householdId, type: choreType })
      .sort({ _id: 1 })
      .toArray(),
  ]);

  if (members.length < 2) {
    return { status: "not-enough-members" };
  }

  if (!chores.length) {
    return { status: "no-chores" };
  }

  if (chores.some((chore) => chore.status === "pending_review")) {
    return { status: "pending-review" };
  }

  const periodStart = getChorePeriodStart(choreType, now);
  const rotationField = `choreAssignmentsRotatedAt.${choreType}`;
  const lastRotation = household.choreAssignmentsRotatedAt?.[choreType];

  if (lastRotation instanceof Date && lastRotation >= periodStart) {
    return { status: "already-rotated" };
  }

  // Teacher: [rotationField]는 변수 값으로 필드 이름을 만드는 문법입니다. 날짜 조건을 updateOne에 함께 넣어 두 관리자의 동시 교대를 막는 과정을 비교하고, 사전 if 검사만 남겼을 때를 생각해 보기.
  try {
    await applyOverdueChoreRatings({ chores, householdId, now });
  } catch (error) {
    console.error("Overdue chore ratings could not all be applied.", error);
    return { status: "overdue-rating-error" };
  }

  try {
    await preserveChoreCompletions(chores);
  } catch (error) {
    console.error(
      "Completed chore history could not be preserved before rotation.",
      error,
    );
    return { status: "history-error" };
  }

  const reservation = await db.collection("households").updateOne(
    {
      _id: householdObjectId,
      $or: [
        { [rotationField]: { $exists: false } },
        { [rotationField]: null },
        { [rotationField]: { $lt: periodStart } },
      ],
    },
    {
      $set: { [rotationField]: now },
    },
  );

  if (reservation.modifiedCount !== 1) {
    return { status: "already-rotated" };
  }

  const rotationId = new ObjectId().toHexString();
  const memberIds = members.map((member) => member.userId);
  const operations = chores.map((chore) => {
    const currentMemberIndex = memberIds.indexOf(chore.user);
    // Teacher: 나머지 연산 %는 마지막 담당자 다음을 0번으로 돌립니다. 구성원 3명과 기존 담당자가 없는 경우를 손으로 계산하고, AI에게 if/else로 푼 버전과 비교해 달라고 요청해 보기.
    const nextMemberIndex =
      currentMemberIndex === -1
        ? 0
        : (currentMemberIndex + 1) % memberIds.length;

    return {
      updateOne: {
        filter: {
          _id: chore._id,
          householdId,
          type: choreType,
          deadline: chore.deadline,
          status: chore.status,
          user: chore.user,
          assignmentRotationId: { $exists: false },
        },
        update: {
          $set: {
            assignmentRotationId: rotationId,
            deadline: advanceChoreDeadline(chore.deadline, choreType, now),
            imageurl: "",
            status: "pending",
            user: memberIds[nextMemberIndex],
          },
          // Teacher: 필드 이름 배열 → [이름, 빈 문자열] 쌍 → 객체로 바꿔 여러 필드를 제거합니다. $unset에서 빈 문자열이 저장되는지 확인하고, AI에게 일반 객체와 for...of로 같은 갱신 문서를 만들게 해 보기.
          $unset: Object.fromEntries(
            clearedCompletionFields.map((fieldName) => [fieldName, ""]),
          ),
        },
      },
    };
  });

  // Teacher: bulkWrite의 ordered:false는 여러 쓰기를 한 트랜잭션으로 묶는 설정이 아닙니다. 일부 성공 후 실패하는 예로 rotationId와 rollback 필터를 따라가고, 복원도 실패하면 recovery-required가 되는 이유를 설명해 보기.
  let choresWereRotated = false;

  try {
    const result = await db
      .collection("chores")
      .bulkWrite(operations, { ordered: false });
    choresWereRotated = result.matchedCount === operations.length;
  } catch (error) {
    console.error("Chore assignments could not all be rotated.", error);
  }

  if (!choresWereRotated) {
    try {
      const choresWereRestored = await rollbackRotatedChores({
        chores,
        householdId,
        rotationId,
      });

      if (!choresWereRestored) {
        return { status: "recovery-required" };
      }

      const reservationWasRestored = await restoreRotationReservation({
        household,
        householdObjectId,
        lastRotation,
        now,
        rotationField,
      });

      return {
        status: reservationWasRestored ? "conflict" : "recovery-required",
      };
    } catch (error) {
      console.error("The interrupted chore rotation could not be restored.", error);
      return { status: "recovery-required" };
    }
  }

  try {
    await db.collection("chores").updateMany(
      { householdId, assignmentRotationId: rotationId },
      { $unset: { assignmentRotationId: "" } },
    );
  } catch (error) {
    console.error("Completed chore rotation markers could not be removed.", error);
  }

  return { status: "rotated" };
}

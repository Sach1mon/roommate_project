import { ObjectId } from "mongodb";

import { db } from "./db.js";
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
      .collection("user")
      .find(
        { householdId, participatesAsMember: { $ne: false } },
        { projection: { createdAt: 1 } },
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
  const memberIds = members.map((member) => member._id.toHexString());
  const operations = chores.map((chore) => {
    const currentMemberIndex = memberIds.indexOf(chore.user);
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
          $unset: Object.fromEntries(
            clearedCompletionFields.map((fieldName) => [fieldName, ""]),
          ),
        },
      },
    };
  });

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

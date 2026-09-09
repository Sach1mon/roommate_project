"use server";

import {
  isChoreType,
  readFormValue,
  redirectToChoreManagement,
  refreshChorePages,
} from "@/app/actions/chores/shared.js";
import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";

function getPeriodStart(choreType, date) {
  const periodStart = new Date(date);

  periodStart.setUTCHours(0, 0, 0, 0);

  if (choreType === "weekly") {
    const daysSinceMonday = (periodStart.getUTCDay() + 6) % 7;
    periodStart.setUTCDate(periodStart.getUTCDate() - daysSinceMonday);
  } else {
    periodStart.setUTCDate(1);
  }

  return periodStart;
}

function advanceDeadline(currentDeadline, choreType, now) {
  const deadline =
    currentDeadline instanceof Date && !Number.isNaN(currentDeadline.getTime())
      ? new Date(currentDeadline)
      : new Date(now);

  do {
    if (choreType === "weekly") {
      deadline.setUTCDate(deadline.getUTCDate() + 7);
    } else {
      const dayOfMonth = deadline.getUTCDate();

      deadline.setUTCDate(1);
      deadline.setUTCMonth(deadline.getUTCMonth() + 1);

      const lastDayOfNewMonth = new Date(
        Date.UTC(deadline.getUTCFullYear(), deadline.getUTCMonth() + 1, 0),
      ).getUTCDate();

      deadline.setUTCDate(Math.min(dayOfMonth, lastDayOfNewMonth));
    }
  } while (deadline <= now);

  return deadline;
}

export async function rotateChoreAssignmentsAction(formData) {
  const { household, householdId, householdObjectId } =
    await requireHouseholdAdmin();
  const choreType = readFormValue(formData, "choreType");

  if (!isChoreType(choreType)) {
    redirectToChoreManagement("Choose a valid chore schedule to rotate.");
  }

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
    redirectToChoreManagement(
      "At least two household members are needed to rotate assignments.",
    );
  }

  if (!chores.length) {
    redirectToChoreManagement(`There are no ${choreType} chores to rotate.`);
  }

  if (chores.some((chore) => chore.status === "pending_review")) {
    redirectToChoreManagement(
      `Resolve all pending ${choreType} chore reviews before rotating assignments.`,
    );
  }

  const now = new Date();
  const periodStart = getPeriodStart(choreType, now);
  const rotationField = `choreAssignmentsRotatedAt.${choreType}`;
  const lastRotation = household.choreAssignmentsRotatedAt?.[choreType];

  if (lastRotation instanceof Date && lastRotation >= periodStart) {
    redirectToChoreManagement(
      `${choreType === "weekly" ? "Weekly" : "Monthly"} assignments have already been rotated for this period.`,
    );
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
      $set: {
        [rotationField]: now,
      },
    },
  );

  if (reservation.modifiedCount !== 1) {
    redirectToChoreManagement(
      `${choreType === "weekly" ? "Weekly" : "Monthly"} assignments have already been rotated for this period.`,
    );
  }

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
        },
        update: {
          $set: {
            deadline: advanceDeadline(chore.deadline, choreType, now),
            imageurl: "",
            status: "pending",
            user: memberIds[nextMemberIndex],
          },
          $unset: {
            completionRating: "",
            completionReviewMessage: "",
            declineReason: "",
            reviewedAt: "",
            reviewedBy: "",
            submittedAt: "",
          },
        },
      },
    };
  });

  try {
    await db.collection("chores").bulkWrite(operations);
  } catch (error) {
    console.error(error);

    const previousRotationWasStored = Object.hasOwn(
      household.choreAssignmentsRotatedAt || {},
      choreType,
    );
    const rollback = previousRotationWasStored
      ? { $set: { [rotationField]: lastRotation } }
      : { $unset: { [rotationField]: "" } };

    await db.collection("households").updateOne(
      {
        _id: householdObjectId,
        [rotationField]: now,
      },
      rollback,
    );

    redirectToChoreManagement(
      "The assignments could not be rotated. Try again.",
    );
  }

  try {
    await db.collection("chore_images").deleteMany({
      householdId,
      choreId: { $in: chores.map((chore) => chore._id.toHexString()) },
    });
  } catch (error) {
    console.error("Previous chore images could not be removed.", error);
  }

  refreshChorePages();
  redirectToChoreManagement(
    `${choreType === "weekly" ? "Weekly" : "Monthly"} assignments rotated.`,
  );
}

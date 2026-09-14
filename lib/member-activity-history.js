import { db } from "./db.js";
import { getChorePeriodStart } from "./utils/chore-schedule.js";
import {
  getChoreCompletionId,
  mergeRecentMemberActivities,
  recentMemberActivityLimit,
} from "./utils/member-activity-history.js";

const oneWeekInMilliseconds = 7 * 24 * 60 * 60 * 1000;

function createCompletionRecord(chore) {
  const completionId = getChoreCompletionId(chore);

  if (
    chore?.status !== "completed" ||
    !completionId ||
    typeof chore.householdId !== "string" ||
    typeof chore.user !== "string" ||
    !(chore.reviewedAt instanceof Date)
  ) {
    return null;
  }

  return {
    completionId,
    householdId: chore.householdId,
    choreId: chore._id.toHexString(),
    description: chore.description,
    userId: chore.user,
    userName: chore.userName || "",
    type: chore.type,
    deadline: chore.deadline,
    imageurl: chore.imageurl || "",
    submittedAt: chore.submittedAt,
    completionRating: chore.completionRating,
    completionReviewMessage: chore.completionReviewMessage || "",
    reviewedAt: chore.reviewedAt,
    reviewedBy: chore.reviewedBy || "",
    reviewedByName: chore.reviewedByName || "",
  };
}

export async function preserveChoreCompletion(chore) {
  const completionRecord = createCompletionRecord(chore);

  if (!completionRecord) {
    return false;
  }

  await db.collection("chore_completion_history").updateOne(
    { completionId: completionRecord.completionId },
    { $setOnInsert: completionRecord },
    { upsert: true },
  );

  return true;
}

export async function preserveChoreCompletions(chores) {
  const completionRecords = chores
    .map(createCompletionRecord)
    .filter(Boolean);

  if (!completionRecords.length) {
    return;
  }

  await db.collection("chore_completion_history").bulkWrite(
    completionRecords.map((completionRecord) => ({
      updateOne: {
        filter: { completionId: completionRecord.completionId },
        update: { $setOnInsert: completionRecord },
        upsert: true,
      },
    })),
    { ordered: false },
  );
}

export async function getRecentWeeklyMemberActivities({
  householdId,
  now = new Date(),
  userId,
}) {
  const weekStart = getChorePeriodStart("weekly", now);
  const nextWeekStart = new Date(
    weekStart.getTime() + oneWeekInMilliseconds,
  );
  const dateCondition = {
    $gte: weekStart,
    $lt: nextWeekStart,
  };
  const [storedCompletions, currentCompletedChores, roommateReviews] =
    await Promise.all([
      db
        .collection("chore_completion_history")
        .find({
          householdId,
          userId,
          reviewedAt: dateCondition,
        })
        .sort({ reviewedAt: -1, _id: -1 })
        .limit(recentMemberActivityLimit)
        .toArray(),
      db
        .collection("chores")
        .find({
          householdId,
          user: userId,
          status: "completed",
          reviewedAt: dateCondition,
        })
        .sort({ reviewedAt: -1, _id: -1 })
        .limit(recentMemberActivityLimit)
        .toArray(),
      db
        .collection("rating_requests")
        .find({
          householdId,
          reviewerUserId: userId,
          status: "approved",
          reviewedAt: dateCondition,
        })
        .sort({ reviewedAt: -1, _id: -1 })
        .limit(recentMemberActivityLimit)
        .toArray(),
    ]);

  return mergeRecentMemberActivities(
    storedCompletions,
    currentCompletedChores,
    roommateReviews,
  );
}

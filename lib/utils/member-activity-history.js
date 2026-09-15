export const recentMemberActivityLimit = 20;

function readDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function getChoreCompletionId(chore) {
  if (typeof chore?.completionId === "string" && chore.completionId) {
    return chore.completionId;
  }

  if (
    typeof chore?.ratingApplicationId === "string" &&
    chore.ratingApplicationId
  ) {
    return chore.ratingApplicationId;
  }

  const choreId =
    typeof chore?.choreId === "string"
      ? chore.choreId
      : chore?._id?.toHexString?.() || "";
  const reviewedAt = readDate(chore?.reviewedAt);

  if (!choreId || !reviewedAt) {
    return "";
  }

  return `chore-completion:${choreId}:${reviewedAt.toISOString()}`;
}

function normalizeChoreCompletion(completion) {
  const completionId = getChoreCompletionId(completion);
  const occurredAt = readDate(completion?.reviewedAt);

  if (!completionId || !occurredAt) {
    return null;
  }

  return {
    ...completion,
    activityId: `chore:${completionId}`,
    activityType: "chore-completion",
    completionId,
    occurredAt,
    reviewedAt: occurredAt,
  };
}

function normalizeRoommateReview(review) {
  const reviewId = review?._id?.toHexString?.() || "";
  const occurredAt = readDate(review?.reviewedAt);

  if (!reviewId || !occurredAt || review?.status !== "approved") {
    return null;
  }

  return {
    ...review,
    activityId: `roommate-review:${reviewId}`,
    activityType: "roommate-review",
    occurredAt,
    reviewedAt: occurredAt,
  };
}

export function mergeRecentMemberActivities(
  storedCompletions,
  currentCompletedChores,
  roommateReviews,
  limit = recentMemberActivityLimit,
) {
  const activitiesById = new Map();
  const activities = [
    ...storedCompletions.map(normalizeChoreCompletion),
    ...currentCompletedChores.map(normalizeChoreCompletion),
    ...roommateReviews.map(normalizeRoommateReview),
  ].filter(Boolean);

  for (const activity of activities) {
    const existingActivity = activitiesById.get(activity.activityId);

    if (
      !existingActivity ||
      activity.occurredAt.getTime() > existingActivity.occurredAt.getTime()
    ) {
      activitiesById.set(activity.activityId, activity);
    }
  }

  return [...activitiesById.values()]
    .sort((firstActivity, secondActivity) => {
      const dateDifference =
        secondActivity.occurredAt.getTime() -
        firstActivity.occurredAt.getTime();

      if (dateDifference !== 0) {
        return dateDifference;
      }

      return secondActivity.activityId.localeCompare(firstActivity.activityId);
    })
    .slice(0, limit);
}

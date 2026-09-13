export const recentChoreCompletionLimit = 20;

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

export function mergeRecentChoreCompletions(
  storedCompletions,
  currentCompletedChores,
  limit = recentChoreCompletionLimit,
) {
  const completionsById = new Map();

  for (const completion of [
    ...storedCompletions,
    ...currentCompletedChores,
  ]) {
    const completionId = getChoreCompletionId(completion);
    const reviewedAt = readDate(completion?.reviewedAt);

    if (!completionId || !reviewedAt) {
      continue;
    }

    const normalizedCompletion = {
      ...completion,
      completionId,
      reviewedAt,
    };
    const existingCompletion = completionsById.get(completionId);

    if (
      !existingCompletion ||
      reviewedAt.getTime() > existingCompletion.reviewedAt.getTime()
    ) {
      completionsById.set(completionId, normalizedCompletion);
    }
  }

  return [...completionsById.values()]
    .sort((firstCompletion, secondCompletion) => {
      const dateDifference =
        secondCompletion.reviewedAt.getTime() -
        firstCompletion.reviewedAt.getTime();

      if (dateDifference !== 0) {
        return dateDifference;
      }

      return secondCompletion.completionId.localeCompare(
        firstCompletion.completionId,
      );
    })
    .slice(0, limit);
}

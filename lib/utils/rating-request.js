export const RATING_REQUEST_COOLDOWN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

export function getNextRatingRequestDate(createdAt) {
  const submittedAt =
    createdAt instanceof Date ? createdAt : new Date(createdAt);

  if (Number.isNaN(submittedAt.getTime())) {
    return null;
  }

  return new Date(
    submittedAt.getTime() + RATING_REQUEST_COOLDOWN_MILLISECONDS,
  );
}

export function canSubmitRatingRequest(createdAt, now = new Date()) {
  const nextRequestDate = getNextRatingRequestDate(createdAt);

  return !nextRequestDate || now.getTime() >= nextRequestDate.getTime();
}

export function calculateUpdatedRating(currentRating, receivedPoints) {
  if (
    !Number.isInteger(receivedPoints) ||
    receivedPoints < 1 ||
    receivedPoints > 10
  ) {
    throw new RangeError("Received points must be an integer from 1 to 10.");
  }

  const validCurrentRating =
    typeof currentRating === "number" &&
    currentRating >= 0 &&
    currentRating <= 100;
  const ratingBeforeReview = validCurrentRating ? currentRating : 50;

  return (ratingBeforeReview + receivedPoints * 10) / 2;
}

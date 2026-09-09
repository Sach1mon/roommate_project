import { ObjectId } from "mongodb";

import { db } from "@/lib/db.js";
import { calculateUpdatedRating } from "@/lib/utils/rating.js";

export async function applyRatingToUser({ householdId, points, userId }) {
  if (!ObjectId.isValid(userId)) {
    return null;
  }

  const userObjectId = new ObjectId(userId);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const user = await db.collection("user").findOne(
      {
        _id: userObjectId,
        householdId,
        participatesAsMember: { $ne: false },
      },
      { projection: { rating: 1 } },
    );

    if (!user) {
      return null;
    }

    const updatedRating = calculateUpdatedRating(user.rating, points);
    const ratingCondition =
      typeof user.rating === "number"
        ? { rating: user.rating }
        : {
            $or: [
              { rating: { $exists: false } },
              { rating: { $not: { $type: "number" } } },
            ],
          };

    const result = await db.collection("user").updateOne(
      {
        _id: userObjectId,
        householdId,
        participatesAsMember: { $ne: false },
        ...ratingCondition,
      },
      {
        $set: {
          rating: updatedRating,
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount === 1) {
      return updatedRating;
    }
  }

  throw new Error("The user's rating changed too many times during review.");
}

import { ObjectId } from "mongodb";

import { db } from "./db.js";

export async function applyRatingToUser({
  eventId,
  householdId,
  points,
  userId,
}) {
  if (!Number.isInteger(points) || points < 1 || points > 10) {
    throw new RangeError("Rating points must be an integer from 1 to 10.");
  }

  if (!ObjectId.isValid(userId) || !eventId) {
    return null;
  }

  const userObjectId = new ObjectId(userId);
  const users = db.collection("user");
  const updatedUser = await users.findOneAndUpdate(
    {
      _id: userObjectId,
      householdId,
      participatesAsMember: { $ne: false },
      appliedRatingEvents: { $ne: eventId },
    },
    [
      {
        $set: {
          appliedRatingEvents: {
            $concatArrays: [
              {
                $cond: [
                  { $isArray: "$appliedRatingEvents" },
                  "$appliedRatingEvents",
                  [],
                ],
              },
              [eventId],
            ],
          },
          rating: {
            $divide: [
              {
                $add: [
                  {
                    $cond: [
                      {
                        $and: [
                          { $isNumber: "$rating" },
                          { $gte: ["$rating", 0] },
                          { $lte: ["$rating", 100] },
                        ],
                      },
                      "$rating",
                      50,
                    ],
                  },
                  points * 10,
                ],
              },
              2,
            ],
          },
          updatedAt: new Date(),
        },
      },
    ],
    {
      projection: { rating: 1 },
      returnDocument: "after",
    },
  );

  if (updatedUser) {
    return updatedUser.rating;
  }

  const existingApplication = await users.findOne(
    {
      _id: userObjectId,
      householdId,
      participatesAsMember: { $ne: false },
      appliedRatingEvents: eventId,
    },
    { projection: { rating: 1 } },
  );

  return existingApplication?.rating ?? null;
}

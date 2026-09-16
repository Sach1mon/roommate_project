import { ObjectId } from "mongodb";

import { db } from "./db.js";
import { houseUsersCollectionName } from "./house-users.js";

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

  const houseUsers = db.collection(houseUsersCollectionName);
  // Teacher: 갱신값이 객체가 아니라 배열인 것은 DB의 집계식으로 현재 rating을 계산하기 때문입니다. 50점에 평가 8점을 받으면 (50 + 80) / 2 = 65가 되는 과정을 $cond·$add·$divide 순서로 풀어 보기.
  const updatedHouseUser = await houseUsers.findOneAndUpdate(
    {
      householdId,
      userId,
      participatesAsMember: { $ne: false },
      // Teacher: 같은 평가를 재시도해도 점수를 두 번 반영하지 않으려는 조건입니다. 아래 배열 기록과 한 문서에서 함께 갱신되는 이유를 확인하고, find → JS 계산 → 무조건 update로 바꿀 때 동시 처리 차이를 비교해 보기.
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

  if (updatedHouseUser) {
    return updatedHouseUser.rating;
  }

  const existingApplication = await houseUsers.findOne(
    {
      householdId,
      userId,
      participatesAsMember: { $ne: false },
      appliedRatingEvents: eventId,
    },
    { projection: { rating: 1 } },
  );

  return existingApplication?.rating ?? null;
}

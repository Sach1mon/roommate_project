import { ObjectId } from "mongodb";

import { db } from "./db.js";

export const houseUsersCollectionName = "house_users";

export async function getHouseUser({ householdId, userId }) {
  if (!ObjectId.isValid(householdId) || !ObjectId.isValid(userId)) {
    return null;
  }

  return db.collection(houseUsersCollectionName).findOne({
    householdId,
    userId,
  });
}

export async function getHouseUserProfile({
  householdId,
  participatingOnly = false,
  userId,
}) {
  const houseUser = await getHouseUser({ householdId, userId });

  if (!houseUser || (participatingOnly && houseUser.participatesAsMember === false)) {
    return null;
  }

  const user = await db.collection("user").findOne({
    _id: new ObjectId(userId),
  });

  if (!user) {
    return null;
  }

  return {
    ...user,
    participatesAsMember: houseUser.participatesAsMember,
    rating: houseUser.rating,
  };
}

export async function getHouseholdMembers(household) {
  const householdId = household._id.toHexString();

  return db
    .collection(houseUsersCollectionName)
    .aggregate([
      { $match: { householdId } },
      {
        $set: {
          userObjectId: {
            $convert: {
              input: "$userId",
              to: "objectId",
              onError: null,
              onNull: null,
            },
          },
        },
      },
      {
        $lookup: {
          from: "user",
          localField: "userObjectId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: "$user._id",
          createdAt: 1,
          email: "$user.email",
          name: "$user.name",
          notificationSettings: "$user.notificationSettings",
          participatesAsMember: 1,
          rating: 1,
          role: {
            $cond: [{ $eq: ["$userId", household.userId] }, "admin", "user"],
          },
          userId: 1,
          username: "$user.username",
        },
      },
      { $sort: { role: 1, name: 1 } },
    ])
    .toArray();
}

export async function getUserHouseholds(userId) {
  if (!ObjectId.isValid(userId)) {
    return [];
  }

  return db
    .collection(houseUsersCollectionName)
    .aggregate([
      { $match: { userId } },
      {
        $set: {
          householdObjectId: {
            $convert: {
              input: "$householdId",
              to: "objectId",
              onError: null,
              onNull: null,
            },
          },
        },
      },
      {
        $lookup: {
          from: "households",
          localField: "householdObjectId",
          foreignField: "_id",
          as: "household",
        },
      },
      { $unwind: "$household" },
      {
        $replaceWith: {
          $mergeObjects: [
            "$household",
            {
              participatesAsMember: "$participatesAsMember",
              rating: "$rating",
            },
          ],
        },
      },
      { $sort: { name: 1 } },
    ])
    .toArray();
}

export async function getUserHouseholdCapabilities(userId) {
  if (!ObjectId.isValid(userId)) {
    return { isHost: false, participatesAsMember: false };
  }

  const [hostedHousehold, participatingHouseUser] = await Promise.all([
    db.collection("households").findOne(
      { userId },
      { projection: { _id: 1 } },
    ),
    db.collection(houseUsersCollectionName).findOne(
      { userId, participatesAsMember: { $ne: false } },
      { projection: { _id: 1 } },
    ),
  ]);

  return {
    isHost: Boolean(hostedHousehold),
    participatesAsMember: Boolean(participatingHouseUser),
  };
}

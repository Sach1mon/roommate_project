import { ObjectId } from "mongodb";

import { db } from "@/lib/db.js";
import { notifyHouseholdAdmins } from "@/lib/notifications.js";
import {
  getNextRatingRequestDate,
  RATING_REQUEST_COOLDOWN_MILLISECONDS,
} from "@/lib/utils/rating-request.js";

export async function createRatingRequest({
  householdId,
  message,
  now = new Date(),
  ratedUserId,
  rating,
  reviewer,
}) {
  const reviewerUserId = reviewer._id.toHexString();
  const ratedUser = await db.collection("user").findOne(
    {
      _id: new ObjectId(ratedUserId),
      householdId,
      participatesAsMember: { $ne: false },
    },
    { projection: { name: 1 } },
  );

  if (!ratedUser || ratedUserId === reviewerUserId) {
    return { status: "invalid-target" };
  }

  const cooldownStart = new Date(
    now.getTime() - RATING_REQUEST_COOLDOWN_MILLISECONDS,
  );
  const ratingRequests = db.collection("rating_requests");
  const recentRequest = await ratingRequests.findOne(
    {
      householdId,
      ratedUser: ratedUserId,
      reviewerUserId,
      createdAt: { $gt: cooldownStart },
    },
    { sort: { createdAt: -1 } },
  );

  if (recentRequest) {
    return {
      availableAt: getNextRatingRequestDate(recentRequest.createdAt),
      status: "cooldown",
    };
  }

  const result = await ratingRequests.insertOne({
    householdId,
    reviewerUserId,
    ratedUser: ratedUserId,
    rating,
    message,
    status: "pending",
    createdAt: now,
  });
  const firstRequestInWindow = await ratingRequests
    .find({
      householdId,
      ratedUser: ratedUserId,
      reviewerUserId,
      createdAt: { $gt: cooldownStart },
    })
    .sort({ createdAt: 1, _id: 1 })
    .limit(1)
    .next();

  if (!firstRequestInWindow?._id.equals(result.insertedId)) {
    await ratingRequests.deleteOne({ _id: result.insertedId });

    return {
      availableAt: getNextRatingRequestDate(firstRequestInWindow?.createdAt),
      status: "cooldown",
    };
  }

  await notifyHouseholdAdmins({
    householdId,
    message: `${reviewer.name} submitted a roommate review for ${ratedUser.name}.`,
    settingName: "pendingRatingRequests",
    type: "rating_request_pending",
  });

  return { requestId: result.insertedId.toHexString(), status: "created" };
}

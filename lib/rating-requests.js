import { ObjectId } from "mongodb";

import { db } from "./db.js";
import { getHouseUserProfile } from "./house-users.js";
import {
  notifyHouseholdAdmins,
  notifyRatingChanged,
} from "./notifications.js";
import { applyRatingToUser } from "./user-ratings.js";
import {
  getNextRatingRequestDate,
  RATING_REQUEST_COOLDOWN_MILLISECONDS,
} from "./utils/rating-request.js";

const incompleteClaimTimeoutMilliseconds = 2 * 60 * 1000;

function getCooldownId(householdId, reviewerUserId, ratedUserId) {
  return `${householdId}:${reviewerUserId}:${ratedUserId}`;
}

function cooldownResult(lastSubmittedAt) {
  return {
    availableAt: getNextRatingRequestDate(lastSubmittedAt),
    status: "cooldown",
  };
}

export async function createRatingRequest({
  autoApprove = false,
  householdId,
  message,
  now = new Date(),
  ratedUserId,
  rating,
  reviewer,
}) {
  const reviewerUserId = reviewer._id.toHexString();
  const ratedUser = await getHouseUserProfile({
    householdId,
    participatingOnly: true,
    userId: ratedUserId,
  });

  if (!ratedUser || ratedUserId === reviewerUserId) {
    return { status: "invalid-target" };
  }

  const cooldownStart = new Date(
    now.getTime() - RATING_REQUEST_COOLDOWN_MILLISECONDS,
  );
  const ratingRequests = db.collection("rating_requests");
  const cooldowns = db.collection("rating_request_cooldowns");
  const cooldownId = getCooldownId(
    householdId,
    reviewerUserId,
    ratedUserId,
  );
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
    try {
      await cooldowns.updateOne(
        { _id: cooldownId },
        {
          $set: {
            householdId,
            lastSubmittedAt: recentRequest.createdAt,
            ratedUserId,
            requestId: recentRequest._id.toHexString(),
            reviewerUserId,
            state: "active",
          },
          $unset: { claimedAt: "" },
        },
        { upsert: true },
      );
    } catch (error) {
      if (error?.code !== 11000) {
        throw error;
      }
    }

    return cooldownResult(recentRequest.createdAt);
  }

  const currentCooldown = await cooldowns.findOne({ _id: cooldownId });

  if (
    currentCooldown?.lastSubmittedAt instanceof Date &&
    currentCooldown.lastSubmittedAt > cooldownStart
  ) {
    const staleClaimCutoff = new Date(
      now.getTime() - incompleteClaimTimeoutMilliseconds,
    );
    const claimIsStale =
      currentCooldown.state === "claiming" &&
      currentCooldown.claimedAt instanceof Date &&
      currentCooldown.claimedAt <= staleClaimCutoff;

    if (!claimIsStale) {
      return cooldownResult(currentCooldown.lastSubmittedAt);
    }

    await cooldowns.deleteOne({
      _id: cooldownId,
      requestId: currentCooldown.requestId,
      state: "claiming",
    });
  }

  const requestObjectId = new ObjectId();
  const requestId = requestObjectId.toHexString();

  try {
    await cooldowns.updateOne(
      {
        _id: cooldownId,
        $or: [
          { lastSubmittedAt: { $exists: false } },
          { lastSubmittedAt: { $lte: cooldownStart } },
        ],
      },
      {
        $set: {
          claimedAt: now,
          householdId,
          lastSubmittedAt: now,
          ratedUserId,
          requestId,
          reviewerUserId,
          state: "claiming",
        },
      },
      { upsert: true },
    );
  } catch (error) {
    if (error?.code !== 11000) {
      throw error;
    }

    const winningCooldown = await cooldowns.findOne({ _id: cooldownId });

    return cooldownResult(winningCooldown?.lastSubmittedAt || now);
  }

  try {
    await ratingRequests.insertOne({
      _id: requestObjectId,
      householdId,
      reviewerUserId,
      ratedUser: ratedUserId,
      rating,
      message,
      status: "pending",
      createdAt: now,
    });
  } catch (error) {
    await cooldowns.deleteOne({
      _id: cooldownId,
      requestId,
      state: "claiming",
    });
    throw error;
  }

  const activation = await cooldowns.updateOne(
    {
      _id: cooldownId,
      requestId,
      state: { $in: ["active", "claiming"] },
    },
    {
      $set: { state: "active" },
      $unset: { claimedAt: "" },
    },
  );

  if (activation.matchedCount !== 1) {
    await ratingRequests.deleteOne({ _id: requestObjectId });
    const winningCooldown = await cooldowns.findOne({ _id: cooldownId });

    return cooldownResult(winningCooldown?.lastSubmittedAt || now);
  }

  if (autoApprove) {
    const approvalEventId = `rating-request:${requestId}:automatic`;
    const claim = await ratingRequests.updateOne(
      {
        _id: requestObjectId,
        approvalEventId: { $exists: false },
        status: "pending",
      },
      { $set: { approvalEventId } },
    );

    if (claim.modifiedCount !== 1) {
      return { requestId, status: "approval-error" };
    }

    let updatedRating;

    try {
      updatedRating = await applyRatingToUser({
        eventId: approvalEventId,
        householdId,
        points: rating,
        userId: ratedUserId,
      });
    } catch (error) {
      console.error("The administrator rating could not be applied.", error);
    }

    if (updatedRating === null || updatedRating === undefined) {
      return { requestId, status: "approval-error" };
    }

    const completion = await ratingRequests.updateOne(
      {
        _id: requestObjectId,
        approvalEventId,
        status: "pending",
      },
      {
        $set: {
          ratingApplicationId: approvalEventId,
          reviewedAt: now,
          reviewedBy: reviewerUserId,
          status: "approved",
        },
        $unset: { approvalEventId: "" },
      },
    );

    if (completion.modifiedCount !== 1) {
      return { requestId, status: "approval-error" };
    }

    await notifyRatingChanged({
      householdId,
      rating: updatedRating,
      user: ratedUser,
    });

    return { requestId, status: "approved" };
  }

  await notifyHouseholdAdmins({
    householdId,
    messageKey: "notifications.ratingRequestPending",
    messageParams: { rated: ratedUser.name, reviewer: reviewer.name },
    settingName: "pendingRatingRequests",
    type: "rating_request_pending",
  });

  return { requestId, status: "created" };
}

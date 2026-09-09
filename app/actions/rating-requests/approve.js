"use server";

import { ObjectId } from "mongodb";

import {
  readReviewMessage,
  readReviewRating,
  redirectToAdminReviews,
  refreshChoreReviewPages,
} from "@/app/actions/chore-reviews/shared.js";
import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { notifyUser } from "@/lib/notifications.js";
import { applyRatingToUser } from "@/lib/user-ratings.js";

export async function approveRatingRequestAction(formData) {
  const { householdId, session } = await requireHouseholdAdmin();
  const requestId = formData.get("requestId");
  const rating = readReviewRating(formData);
  const message = readReviewMessage(formData);

  if (typeof requestId !== "string" || !ObjectId.isValid(requestId)) {
    redirectToAdminReviews("The rating request could not be found.");
  }

  if (!rating) {
    redirectToAdminReviews("Choose a whole-number rating from 1 to 10.");
  }

  if (!message || message.length > 500) {
    redirectToAdminReviews(
      "Enter a review message of no more than 500 characters.",
    );
  }

  const requestObjectId = new ObjectId(requestId);
  const ratingRequest = await db.collection("rating_requests").findOne({
    _id: requestObjectId,
    householdId,
    status: "pending",
  });

  if (!ratingRequest) {
    redirectToAdminReviews("This rating request is no longer pending.");
  }

  if (
    !ObjectId.isValid(ratingRequest.ratedUser) ||
    !ObjectId.isValid(ratingRequest.reviewerUserId)
  ) {
    redirectToAdminReviews("The rating request contains invalid members.");
  }

  const [ratedUser, reviewer] = await Promise.all([
    db.collection("user").findOne(
      {
        _id: new ObjectId(ratingRequest.ratedUser),
        householdId,
        participatesAsMember: { $ne: false },
      },
      { projection: { notificationSettings: 1, rating: 1 } },
    ),
    db.collection("user").findOne(
      {
        _id: new ObjectId(ratingRequest.reviewerUserId),
        householdId,
        participatesAsMember: { $ne: false },
      },
      { projection: { notificationSettings: 1 } },
    ),
  ]);

  if (!ratedUser || !reviewer) {
    redirectToAdminReviews(
      "Both members must participate in household ratings.",
    );
  }

  const reviewedAt = new Date();
  const claim = await db.collection("rating_requests").updateOne(
    {
      _id: requestObjectId,
      householdId,
      status: "pending",
    },
    {
      $set: {
        message,
        rating,
        reviewedAt,
        reviewedBy: session.user.id,
        status: "approved",
      },
    },
  );

  if (claim.modifiedCount !== 1) {
    redirectToAdminReviews("This rating request was already reviewed.");
  }

  let updatedRating;

  try {
    updatedRating = await applyRatingToUser({
      householdId,
      points: rating,
      userId: ratingRequest.ratedUser,
    });
  } catch (error) {
    console.error(error);
  }

  if (updatedRating === null || updatedRating === undefined) {
    await db.collection("rating_requests").updateOne(
      {
        _id: requestObjectId,
        householdId,
        reviewedAt,
        reviewedBy: session.user.id,
        status: "approved",
      },
      {
        $set: {
          message: ratingRequest.message,
          rating: ratingRequest.rating,
          status: "pending",
        },
        $unset: { reviewedAt: "", reviewedBy: "" },
      },
    );
    redirectToAdminReviews("The member rating could not be updated. Try again.");
  }

  await Promise.all([
    notifyUser({
      user: reviewer,
      settingName: "ratingRequestDecisions",
      type: "rating_request_approved",
      message: "Your roommate rating request was approved by an administrator.",
    }),
    notifyUser({
      user: ratedUser,
      settingName: "ratingChanges",
      type: "rating_changed",
      message: `Your household rating changed to ${updatedRating}.`,
    }),
  ]);

  refreshChoreReviewPages();
  redirectToAdminReviews("Rating request approved and rating updated.");
}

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

export async function approveChoreCompletionAction(formData) {
  const { householdId, session } = await requireHouseholdAdmin();
  const choreId = formData.get("choreId");
  const rating = readReviewRating(formData);
  const message = readReviewMessage(formData);

  if (typeof choreId !== "string" || !ObjectId.isValid(choreId)) {
    redirectToAdminReviews("The chore completion could not be found.");
  }

  if (!rating) {
    redirectToAdminReviews("Choose a whole-number rating from 1 to 10.");
  }

  if (!message || message.length > 500) {
    redirectToAdminReviews(
      "Enter a review message of no more than 500 characters.",
    );
  }

  const choreObjectId = new ObjectId(choreId);
  const chore = await db.collection("chores").findOne({
    _id: choreObjectId,
    householdId,
    status: "pending_review",
  });

  if (!chore) {
    redirectToAdminReviews("This chore completion is no longer pending.");
  }

  if (!ObjectId.isValid(chore.user)) {
    redirectToAdminReviews("The assigned household member is invalid.");
  }

  const reviewedUser = await db.collection("user").findOne(
    {
      _id: new ObjectId(chore.user),
      householdId,
      participatesAsMember: { $ne: false },
    },
    { projection: { name: 1, notificationSettings: 1, rating: 1 } },
  );

  if (!reviewedUser) {
    redirectToAdminReviews("The assigned household member could not be found.");
  }

  const reviewedAt = new Date();
  const claim = await db.collection("chores").updateOne(
    {
      _id: choreObjectId,
      householdId,
      status: "pending_review",
    },
    {
      $set: {
        completionRating: rating,
        completionReviewMessage: message,
        reviewedAt,
        reviewedBy: session.user.id,
        status: "completed",
      },
      $unset: { declineReason: "" },
    },
  );

  if (claim.modifiedCount !== 1) {
    redirectToAdminReviews("This chore completion was already reviewed.");
  }

  let updatedRating;

  try {
    updatedRating = await applyRatingToUser({
      householdId,
      points: rating,
      userId: chore.user,
    });
  } catch (error) {
    console.error(error);
  }

  if (updatedRating === null || updatedRating === undefined) {
    await db.collection("chores").updateOne(
      {
        _id: choreObjectId,
        householdId,
        reviewedAt,
        reviewedBy: session.user.id,
        status: "completed",
      },
      {
        $set: { status: "pending_review" },
        $unset: {
          completionRating: "",
          completionReviewMessage: "",
          reviewedAt: "",
          reviewedBy: "",
        },
      },
    );
    redirectToAdminReviews("The member rating could not be updated. Try again.");
  }

  await Promise.all([
    notifyUser({
      user: reviewedUser,
      settingName: "choreCompletionReviews",
      type: "chore_completion_approved",
      message: `Your completion for "${chore.description}" was approved with a rating of ${rating}/10.`,
    }),
    notifyUser({
      user: reviewedUser,
      settingName: "ratingChanges",
      type: "rating_changed",
      message: `Your household rating changed to ${updatedRating}.`,
    }),
  ]);

  refreshChoreReviewPages();
  redirectToAdminReviews("Chore completion approved and rating updated.");
}

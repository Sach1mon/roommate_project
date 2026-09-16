"use server";

import { ObjectId } from "mongodb";

import {
  readReviewMessage,
  readReviewRating,
  redirectToAdminReviews,
  refreshChoreReviewPages,
} from "@/app/actions/chore-reviews/shared.js";
import { preserveChoreCompletion } from "@/lib/member-activity-history.js";
import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { getHouseUserProfile } from "@/lib/house-users.js";
import { notifyUser } from "@/lib/notifications.js";
import { applyRatingToUser } from "@/lib/user-ratings.js";

export async function approveChoreCompletionAction(formData) {
  const submittedHouseholdId = readReviewMessage(formData, "householdId");
  const { householdId, session, user: administrator } =
    await requireHouseholdAdmin(submittedHouseholdId);
  const choreId = formData.get("choreId");
  let rating = readReviewRating(formData);
  let message = readReviewMessage(formData);

  if (typeof choreId !== "string" || !ObjectId.isValid(choreId)) {
    redirectToAdminReviews(
      "The chore completion could not be found.",
      householdId,
    );
  }

  if (!rating) {
    redirectToAdminReviews(
      "Choose a whole-number rating from 1 to 10.",
      householdId,
    );
  }

  if (!message || message.length > 500) {
    redirectToAdminReviews(
      "Enter a review message of no more than 500 characters.",
      householdId,
    );
  }

  const choreObjectId = new ObjectId(choreId);
  const chore = await db.collection("chores").findOne({
    _id: choreObjectId,
    householdId,
    status: "pending_review",
  });

  if (!chore) {
    redirectToAdminReviews(
      "This chore completion is no longer pending.",
      householdId,
    );
  }

  if (!ObjectId.isValid(chore.user)) {
    redirectToAdminReviews(
      "The assigned household member is invalid.",
      householdId,
    );
  }

  const reviewedUser = await getHouseUserProfile({
    householdId,
    participatingOnly: true,
    userId: chore.user,
  });

  if (!reviewedUser) {
    redirectToAdminReviews(
      "The assigned household member could not be found.",
      householdId,
    );
  }

  let approvalEventId = chore.approvalEventId;

  if (approvalEventId) {
    rating = chore.completionRating;
    message = chore.completionReviewMessage;
  } else {
    approvalEventId = `chore-review:${choreId}:${new ObjectId().toHexString()}`;
    const claim = await db.collection("chores").updateOne(
      {
        _id: choreObjectId,
        householdId,
        status: "pending_review",
        approvalEventId: { $exists: false },
      },
      {
        $set: {
          approvalEventId,
          completionRating: rating,
          completionReviewMessage: message,
        },
      },
    );

    if (claim.modifiedCount !== 1) {
      redirectToAdminReviews(
        "Another administrator started reviewing this chore. Reload and try again.",
        householdId,
      );
    }
  }

  let updatedRating;

  try {
    updatedRating = await applyRatingToUser({
      eventId: approvalEventId,
      householdId,
      points: rating,
      userId: chore.user,
    });
  } catch (error) {
    console.error(error);
  }

  if (updatedRating === null || updatedRating === undefined) {
    redirectToAdminReviews(
      "The member rating could not be updated. Try again.",
      householdId,
    );
  }

  const reviewedAt = new Date();
  const completion = await db.collection("chores").updateOne(
    {
      _id: choreObjectId,
      householdId,
      approvalEventId,
      status: "pending_review",
    },
    {
      $set: {
        ratingApplicationId: approvalEventId,
        reviewedAt,
        reviewedBy: session.user.id,
        status: "completed",
      },
      $unset: { approvalEventId: "", declineReason: "" },
    },
  );

  if (completion.modifiedCount !== 1) {
    redirectToAdminReviews(
      "The rating was applied, but the chore review could not be finalized. Reload and try again.",
      householdId,
    );
  }

  try {
    await preserveChoreCompletion({
      ...chore,
      completionRating: rating,
      completionReviewMessage: message,
      ratingApplicationId: approvalEventId,
      reviewedAt,
      reviewedBy: session.user.id,
      reviewedByName: administrator.name,
      status: "completed",
      userName: reviewedUser.name,
    });
  } catch (error) {
    console.error(
      "The completed chore history could not be stored immediately.",
      error,
    );
  }

  await Promise.all([
    notifyUser({
      user: reviewedUser,
      settingName: "choreCompletionReviews",
      type: "chore_completion_approved",
      messageKey: "notifications.choreApproved",
      messageParams: { description: chore.description, rating },
    }),
    notifyUser({
      user: reviewedUser,
      settingName: "ratingChanges",
      type: "rating_changed",
      messageKey: "notifications.ratingChanged",
      messageParams: { rating: updatedRating },
    }),
  ]);

  refreshChoreReviewPages();
  redirectToAdminReviews(
    "Chore completion approved and rating updated.",
    householdId,
  );
}

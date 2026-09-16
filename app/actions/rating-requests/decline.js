"use server";

import { ObjectId } from "mongodb";

import {
  readReviewMessage,
  redirectToAdminReviews,
  refreshChoreReviewPages,
} from "@/app/actions/chore-reviews/shared.js";
import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { getHouseUserProfile } from "@/lib/house-users.js";
import { notifyUser } from "@/lib/notifications.js";

export async function declineRatingRequestAction(formData) {
  const submittedHouseholdId = readReviewMessage(formData, "householdId");
  const { householdId, session } =
    await requireHouseholdAdmin(submittedHouseholdId);
  const requestId = formData.get("requestId");

  if (typeof requestId !== "string" || !ObjectId.isValid(requestId)) {
    redirectToAdminReviews("The rating request could not be found.", householdId);
  }

  const requestObjectId = new ObjectId(requestId);
  const ratingRequest = await db.collection("rating_requests").findOne({
    _id: requestObjectId,
    householdId,
    status: "pending",
  });

  if (!ratingRequest) {
    redirectToAdminReviews(
      "This rating request is no longer pending.",
      householdId,
    );
  }

  const reviewer = ObjectId.isValid(ratingRequest.reviewerUserId)
    ? await getHouseUserProfile({
        householdId,
        userId: ratingRequest.reviewerUserId,
      })
    : null;
  const result = await db.collection("rating_requests").updateOne(
    {
      _id: requestObjectId,
      householdId,
      status: "pending",
      approvalEventId: { $exists: false },
    },
    {
      $set: {
        reviewedAt: new Date(),
        reviewedBy: session.user.id,
        status: "declined",
      },
    },
  );

  if (result.modifiedCount !== 1) {
    redirectToAdminReviews(
      "This rating request was already reviewed or is being approved.",
      householdId,
    );
  }

  await notifyUser({
    householdId,
    user: reviewer,
    settingName: "ratingRequestDecisions",
    type: "rating_request_declined",
    messageKey: "notifications.ratingRequestDeclined",
  });

  refreshChoreReviewPages();
  redirectToAdminReviews("Rating request declined.", householdId);
}

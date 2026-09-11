"use server";

import { ObjectId } from "mongodb";

import {
  redirectToAdminReviews,
  refreshChoreReviewPages,
} from "@/app/actions/chore-reviews/shared.js";
import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { notifyUser } from "@/lib/notifications.js";

export async function declineRatingRequestAction(formData) {
  const { householdId, session } = await requireHouseholdAdmin();
  const requestId = formData.get("requestId");

  if (typeof requestId !== "string" || !ObjectId.isValid(requestId)) {
    redirectToAdminReviews("The rating request could not be found.");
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

  const reviewer = ObjectId.isValid(ratingRequest.reviewerUserId)
    ? await db.collection("user").findOne(
        {
          _id: new ObjectId(ratingRequest.reviewerUserId),
          householdId,
        },
        { projection: { notificationSettings: 1 } },
      )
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
    );
  }

  await notifyUser({
    user: reviewer,
    settingName: "ratingRequestDecisions",
    type: "rating_request_declined",
    message: "Your roommate rating request was declined by an administrator.",
  });

  refreshChoreReviewPages();
  redirectToAdminReviews("Rating request declined.");
}

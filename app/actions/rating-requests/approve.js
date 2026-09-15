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
  let rating = readReviewRating(formData);
  let message = readReviewMessage(formData);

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

  // Teacher: 승인 예약·점수 반영·요청 완료가 서로 다른 DB 쓰기입니다. 각 단계 직후 실패해 다시 실행했을 때 어떤 값을 재사용하는지 따라가고, AGENTS.md의 단순한 action → lib → DB 구조로 역할을 나누는 안을 AI와 검토해 보기.
  let approvalEventId = ratingRequest.approvalEventId;

  if (approvalEventId) {
    rating = ratingRequest.rating;
    message = ratingRequest.message;
  } else {
    approvalEventId = `rating-request:${requestId}:${new ObjectId().toHexString()}`;
    const claim = await db.collection("rating_requests").updateOne(
      {
        _id: requestObjectId,
        householdId,
        status: "pending",
        approvalEventId: { $exists: false },
      },
      {
        $set: {
          approvalEventId,
          message,
          rating,
        },
      },
    );

    if (claim.modifiedCount !== 1) {
      redirectToAdminReviews(
        "Another administrator started reviewing this request. Reload and try again.",
      );
    }
  }

  let updatedRating;

  try {
    updatedRating = await applyRatingToUser({
      eventId: approvalEventId,
      householdId,
      points: rating,
      userId: ratingRequest.ratedUser,
    });
  } catch (error) {
    console.error(error);
  }

  if (updatedRating === null || updatedRating === undefined) {
    redirectToAdminReviews("The member rating could not be updated. Try again.");
  }

  const reviewedAt = new Date();
  const completion = await db.collection("rating_requests").updateOne(
    {
      _id: requestObjectId,
      householdId,
      approvalEventId,
      status: "pending",
    },
    {
      $set: {
        ratingApplicationId: approvalEventId,
        reviewedAt,
        reviewedBy: session.user.id,
        status: "approved",
      },
      $unset: { approvalEventId: "" },
    },
  );

  if (completion.modifiedCount !== 1) {
    redirectToAdminReviews(
      "The rating was applied, but the request could not be finalized. Reload and try again.",
    );
  }

  await Promise.all([
    notifyUser({
      user: reviewer,
      settingName: "ratingRequestDecisions",
      type: "rating_request_approved",
      messageKey: "notifications.ratingRequestApproved",
    }),
    notifyUser({
      user: ratedUser,
      settingName: "ratingChanges",
      type: "rating_changed",
      messageKey: "notifications.ratingChanged",
      messageParams: { rating: updatedRating },
    }),
  ]);

  refreshChoreReviewPages();
  redirectToAdminReviews("Rating request approved and rating updated.");
}

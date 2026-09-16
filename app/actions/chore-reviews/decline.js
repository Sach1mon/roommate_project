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

export async function declineChoreCompletionAction(formData) {
  const submittedHouseholdId = readReviewMessage(formData, "householdId");
  const { householdId, session } =
    await requireHouseholdAdmin(submittedHouseholdId);
  const choreId = formData.get("choreId");
  const reason = readReviewMessage(formData, "reason");

  if (typeof choreId !== "string" || !ObjectId.isValid(choreId)) {
    redirectToAdminReviews(
      "The chore completion could not be found.",
      householdId,
    );
  }

  if (!reason || reason.length > 500) {
    redirectToAdminReviews(
      "Enter a decline reason of no more than 500 characters.",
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

  const reviewedUser = ObjectId.isValid(chore.user)
    ? await getHouseUserProfile({ householdId, userId: chore.user })
    : null;
  const reviewedAt = new Date();
  const result = await db.collection("chores").updateOne(
    {
      _id: choreObjectId,
      householdId,
      status: "pending_review",
      approvalEventId: { $exists: false },
    },
    {
      $set: {
        declineReason: reason,
        imageurl: "",
        reviewedAt,
        reviewedBy: session.user.id,
        status: "pending",
      },
      $unset: { submittedAt: "" },
    },
  );

  if (result.modifiedCount !== 1) {
    redirectToAdminReviews(
      "This chore completion was already reviewed or is being approved.",
      householdId,
    );
  }

  const imageId =
    typeof chore.imageurl === "string"
      ? chore.imageurl.split("/api/chore-images/").at(1)
      : "";

  if (ObjectId.isValid(imageId)) {
    try {
      await db.collection("chore_images").deleteOne({
        _id: new ObjectId(imageId),
        householdId,
        choreId,
      });
    } catch (error) {
      console.error("The declined chore's stored image could not be removed.", error);
    }
  }
  await notifyUser({
    householdId,
    user: reviewedUser,
    settingName: "choreCompletionReviews",
    type: "chore_completion_declined",
    messageKey: "notifications.choreDeclined",
    messageParams: { description: chore.description, reason },
  });

  refreshChoreReviewPages();
  redirectToAdminReviews(
    "Chore completion declined and returned to the member.",
    householdId,
  );
}

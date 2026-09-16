"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireHouseholdMember } from "@/lib/current-user.js";
import { createRatingRequest } from "@/lib/rating-requests.js";

function readTextValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

function redirectToRatingRequests(message, householdId) {
  redirect(
    `/my-page?householdId=${householdId}&ratingRequestMessage=${encodeURIComponent(message)}#rating-requests`,
  );
}

export async function createRatingRequestAction(formData) {
  const submittedHouseholdId = readTextValue(formData, "householdId");
  const { houseUser, householdId, isHost, user, userObjectId } =
    await requireHouseholdMember(submittedHouseholdId);

  if (houseUser.participatesAsMember === false) {
    redirect(`/dashboard?householdId=${householdId}`);
  }

  const ratedUserId = readTextValue(formData, "ratedUserId");
  const ratingValue = readTextValue(formData, "rating");
  const rating = Number(ratingValue);
  const message = readTextValue(formData, "message");

  if (
    !ObjectId.isValid(ratedUserId) ||
    ratedUserId === userObjectId.toHexString()
  ) {
    redirectToRatingRequests(
      "Choose another participating household member.",
      householdId,
    );
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
    redirectToRatingRequests(
      "Choose a whole-number rating from 1 to 10.",
      householdId,
    );
  }

  if (!message || message.length > 500) {
    redirectToRatingRequests(
      "Enter a review message of no more than 500 characters.",
      householdId,
    );
  }

  const result = await createRatingRequest({
    autoApprove: isHost,
    householdId,
    message,
    ratedUserId,
    rating,
    reviewer: user,
  });

  if (result.status === "invalid-target") {
    redirectToRatingRequests(
      "Choose another participating household member.",
      householdId,
    );
  }

  if (result.status === "cooldown") {
    redirectToRatingRequests(
      "You can review each roommate once every seven days.",
      householdId,
    );
  }

  if (result.status === "approval-error") {
    redirectToRatingRequests(
      "The rating could not be applied automatically. Review the pending request and try again.",
      householdId,
    );
  }

  revalidatePath("/my-page");
  redirectToRatingRequests(
    result.status === "approved"
      ? "Rating request approved and rating updated."
      : "Roommate review submitted for administrator approval.",
    householdId,
  );
}

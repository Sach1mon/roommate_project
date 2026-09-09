"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireCurrentUser } from "@/lib/current-user.js";
import { createRatingRequest } from "@/lib/rating-requests.js";

function readTextValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

function redirectToRatingRequests(message) {
  redirect(
    `/my-page?ratingRequestMessage=${encodeURIComponent(message)}#rating-requests`,
  );
}

export async function createRatingRequestAction(formData) {
  const { user, userObjectId } = await requireCurrentUser();

  if (
    !user.householdId ||
    !ObjectId.isValid(user.householdId) ||
    user.participatesAsMember === false
  ) {
    redirect("/dashboard");
  }

  const ratedUserId = readTextValue(formData, "ratedUserId");
  const ratingValue = readTextValue(formData, "rating");
  const rating = Number(ratingValue);
  const message = readTextValue(formData, "message");

  if (
    !ObjectId.isValid(ratedUserId) ||
    ratedUserId === userObjectId.toHexString()
  ) {
    redirectToRatingRequests("Choose another participating household member.");
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
    redirectToRatingRequests("Choose a whole-number rating from 1 to 10.");
  }

  if (!message || message.length > 500) {
    redirectToRatingRequests(
      "Enter a review message of no more than 500 characters.",
    );
  }

  const result = await createRatingRequest({
    householdId: user.householdId,
    message,
    ratedUserId,
    rating,
    reviewer: user,
  });

  if (result.status === "invalid-target") {
    redirectToRatingRequests("Choose another participating household member.");
  }

  if (result.status === "cooldown") {
    redirectToRatingRequests(
      "You can submit one roommate review every seven days.",
    );
  }

  revalidatePath("/my-page");
  redirectToRatingRequests("Roommate review submitted for administrator approval.");
}

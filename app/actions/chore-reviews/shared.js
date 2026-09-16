import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export function readReviewMessage(formData, fieldName = "message") {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

export function readReviewRating(formData) {
  const value = formData.get("rating");
  const rating = typeof value === "string" ? Number(value) : Number.NaN;

  return Number.isInteger(rating) && rating >= 1 && rating <= 10
    ? rating
    : null;
}

export function redirectToAdminReviews(message, householdId) {
  redirect(
    `/my-page?householdId=${householdId}&reviewMessage=${encodeURIComponent(message)}#admin-reviews`,
  );
}

export function redirectToPersonalChores(message, householdId) {
  redirect(
    `/my-page?householdId=${householdId}&completionMessage=${encodeURIComponent(message)}#my-chores`,
  );
}

export function refreshChoreReviewPages() {
  revalidatePath("/dashboard");
  revalidatePath("/my-page");
}

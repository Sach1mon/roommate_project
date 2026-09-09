"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";

function redirectToParticipation(message) {
  redirect(
    `/my-page?participationMessage=${encodeURIComponent(message)}#household-participation`,
  );
}

export async function updateAdminParticipationAction(formData) {
  const { householdId, session, user, userObjectId } =
    await requireHouseholdAdmin();
  const submittedValue = formData.get("participatesAsMember");

  if (submittedValue !== "true" && submittedValue !== "false") {
    redirectToParticipation("Choose a valid participation setting.");
  }

  const participatesAsMember = submittedValue === "true";
  const currentlyParticipates = user.participatesAsMember !== false;

  if (participatesAsMember === currentlyParticipates) {
    redirectToParticipation("Your participation setting is already up to date.");
  }

  if (!participatesAsMember) {
    const [assignedChore, pendingRatingRequest] = await Promise.all([
      db.collection("chores").findOne(
        {
          householdId,
          user: session.user.id,
        },
        { projection: { _id: 1 } },
      ),
      db.collection("rating_requests").findOne(
        {
          householdId,
          status: "pending",
          $or: [
            { reviewerUserId: session.user.id },
            { ratedUser: session.user.id },
          ],
        },
        { projection: { _id: 1 } },
      ),
    ]);

    if (assignedChore) {
      redirectToParticipation(
        "Reassign or delete all of your chores before stopping participation.",
      );
    }

    if (pendingRatingRequest) {
      redirectToParticipation(
        "Resolve rating requests involving you before stopping participation.",
      );
    }
  }

  const updates = {
    participatesAsMember,
    updatedAt: new Date(),
  };

  if (participatesAsMember && typeof user.rating !== "number") {
    updates.rating = 50;
  }

  const result = await db.collection("user").updateOne(
    {
      _id: userObjectId,
      householdId,
      role: "admin",
    },
    {
      $set: updates,
    },
  );

  if (result.modifiedCount !== 1) {
    redirectToParticipation(
      "Your participation setting could not be changed. Try again.",
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/my-page");
  redirectToParticipation(
    participatesAsMember
      ? "You now participate in household chores and ratings."
      : "You no longer participate in household chores or ratings.",
  );
}

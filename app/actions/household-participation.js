"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { houseUsersCollectionName } from "@/lib/house-users.js";

function redirectToParticipation(message, householdId) {
  redirect(
    `/my-page?householdId=${householdId}&participationMessage=${encodeURIComponent(message)}#household-participation`,
  );
}

export async function updateAdminParticipationAction(formData) {
  const householdId = formData.get("householdId");
  const { houseUser, session } = await requireHouseholdAdmin(householdId);
  const submittedValue = formData.get("participatesAsMember");

  if (submittedValue !== "true" && submittedValue !== "false") {
    redirectToParticipation("Choose a valid participation setting.", householdId);
  }

  const participatesAsMember = submittedValue === "true";
  const currentlyParticipates = houseUser.participatesAsMember !== false;

  if (participatesAsMember === currentlyParticipates) {
    redirectToParticipation(
      "Your participation setting is already up to date.",
      householdId,
    );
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
        householdId,
      );
    }

    if (pendingRatingRequest) {
      redirectToParticipation(
        "Resolve rating requests involving you before stopping participation.",
        householdId,
      );
    }
  }

  const updates = {
    participatesAsMember,
    updatedAt: new Date(),
  };

  if (participatesAsMember && typeof houseUser.rating !== "number") {
    updates.rating = 50;
  }

  const result = await db.collection(houseUsersCollectionName).updateOne(
    {
      householdId,
      userId: session.user.id,
    },
    {
      $set: updates,
    },
  );

  if (result.modifiedCount !== 1) {
    redirectToParticipation(
      "Your participation setting could not be changed. Try again.",
      householdId,
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/my-page");
  redirectToParticipation(
    participatesAsMember
      ? "You now participate in household chores and ratings."
      : "You no longer participate in household chores or ratings.",
    householdId,
  );
}

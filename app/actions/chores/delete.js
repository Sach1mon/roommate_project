"use server";

import { ObjectId } from "mongodb";

import {
  readFormValue,
  redirectToChoreManagement,
  refreshChorePages,
} from "@/app/actions/chores/shared.js";
import { preserveChoreCompletion } from "@/lib/chore-completion-history.js";
import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";

export async function deleteChoreAction(formData) {
  const { householdId } = await requireHouseholdAdmin();
  const choreId = readFormValue(formData, "choreId");

  if (!ObjectId.isValid(choreId)) {
    redirectToChoreManagement("The chore could not be found.");
  }

  const chore = await db.collection("chores").findOne({
    _id: new ObjectId(choreId),
    householdId,
  });

  if (!chore) {
    redirectToChoreManagement("The chore could not be found.");
  }

  if (chore.status === "pending_review") {
    redirectToChoreManagement(
      "Resolve the pending chore review before deleting this chore.",
    );
  }

  if (chore.assignmentRotationId) {
    redirectToChoreManagement(
      "Wait for the current chore rotation to finish before deleting this chore.",
    );
  }

  if (chore.status === "completed") {
    let completionWasPreserved = false;

    try {
      completionWasPreserved = await preserveChoreCompletion(chore);
    } catch (error) {
      console.error(
        "Completed chore history could not be preserved before deletion.",
        error,
      );
    }

    if (!completionWasPreserved) {
      redirectToChoreManagement(
        "Completed chore history could not be preserved, so the chore was not deleted.",
      );
    }
  }

  const result = await db.collection("chores").deleteOne({
    _id: chore._id,
    householdId,
    status: { $ne: "pending_review" },
    assignmentRotationId: { $exists: false },
  });

  if (result.deletedCount !== 1) {
    redirectToChoreManagement("The chore changed before it could be deleted.");
  }

  refreshChorePages();
  redirectToChoreManagement("Chore deleted.");
}

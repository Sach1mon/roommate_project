"use server";

import { ObjectId } from "mongodb";

import {
  readFormValue,
  redirectToChoreManagement,
  refreshChorePages,
} from "@/app/actions/chores/shared.js";
import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";

export async function deleteChoreAction(formData) {
  const { householdId } = await requireHouseholdAdmin();
  const choreId = readFormValue(formData, "choreId");

  if (!ObjectId.isValid(choreId)) {
    redirectToChoreManagement("The chore could not be found.");
  }

  const chore = await db.collection("chores").findOne(
    {
      _id: new ObjectId(choreId),
      householdId,
    },
    { projection: { assignmentRotationId: 1, status: 1 } },
  );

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

  const result = await db.collection("chores").deleteOne({
    _id: chore._id,
    householdId,
    status: { $ne: "pending_review" },
    assignmentRotationId: { $exists: false },
  });

  if (result.deletedCount !== 1) {
    redirectToChoreManagement("The chore changed before it could be deleted.");
  }

  try {
    await db.collection("chore_images").deleteMany({ householdId, choreId });
  } catch (error) {
    console.error("The deleted chore's stored images could not be removed.", error);
  }

  refreshChorePages();
  redirectToChoreManagement("Chore deleted.");
}

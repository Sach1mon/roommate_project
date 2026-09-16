"use server";

import {
  isChoreType,
  readFormValue,
  redirectToChoreManagement,
  refreshChorePages,
} from "@/app/actions/chores/shared.js";
import { rotateChoreAssignments } from "@/lib/chore-rotation.js";
import { requireHouseholdAdmin } from "@/lib/current-user.js";

const resultMessages = {
  "already-rotated": (choreType) =>
    `${choreType === "weekly" ? "Weekly" : "Monthly"} assignments have already been rotated for this period.`,
  conflict: () =>
    "A chore changed during rotation. No assignments were changed; try again.",
  "history-error": () =>
    "Completed chore history could not be preserved, so assignments were not rotated.",
  "no-chores": (choreType) =>
    `There are no ${choreType} chores to rotate.`,
  "not-enough-members": () =>
    "At least two household members are needed to rotate assignments.",
  "overdue-rating-error": () =>
    "An overdue chore rating could not be applied, so assignments were not rotated.",
  "pending-review": (choreType) =>
    `Resolve all pending ${choreType} chore reviews before rotating assignments.`,
  "recovery-required": () =>
    "The assignments could not be safely restored. Check the chore schedule before trying again.",
  rotated: (choreType) =>
    `${choreType === "weekly" ? "Weekly" : "Monthly"} assignments rotated.`,
};

export async function rotateChoreAssignmentsAction(formData) {
  const submittedHouseholdId = readFormValue(formData, "householdId");
  const { household, householdId, householdObjectId } =
    await requireHouseholdAdmin(submittedHouseholdId);
  const choreType = readFormValue(formData, "choreType");

  if (!isChoreType(choreType)) {
    redirectToChoreManagement(
      "Choose a valid chore schedule to rotate.",
      householdId,
    );
  }

  const result = await rotateChoreAssignments({
    choreType,
    household,
    householdId,
    householdObjectId,
  });

  refreshChorePages();
  redirectToChoreManagement(
    resultMessages[result.status](choreType),
    householdId,
  );
}

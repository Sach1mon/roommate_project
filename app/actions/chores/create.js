"use server";

import { ObjectId } from "mongodb";

import {
  isChoreType,
  readFormValue,
  redirectToChoreManagement,
  refreshChorePages,
} from "@/app/actions/chores/shared.js";
import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";

function parseDeadline(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const deadline = new Date(`${value}T23:59:59.999Z`);

  if (
    Number.isNaN(deadline.getTime()) ||
    deadline.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return deadline;
}

export async function createChoreAction(formData) {
  const { householdId } = await requireHouseholdAdmin();
  const description = readFormValue(formData, "description");
  const assignedUserId = readFormValue(formData, "assignedUserId");
  const choreType = readFormValue(formData, "choreType");
  const deadline = parseDeadline(readFormValue(formData, "deadline"));

  if (!description || description.length > 200) {
    redirectToChoreManagement(
      "Enter a chore description of no more than 200 characters.",
    );
  }

  if (!isChoreType(choreType)) {
    redirectToChoreManagement("Choose a weekly or monthly chore schedule.");
  }

  if (!ObjectId.isValid(assignedUserId)) {
    redirectToChoreManagement("Choose a valid household member.");
  }

  if (!deadline) {
    redirectToChoreManagement("Choose a valid chore deadline.");
  }

  const today = new Date();

  today.setUTCHours(0, 0, 0, 0);

  if (deadline < today) {
    redirectToChoreManagement("The chore deadline cannot be in the past.");
  }

  const assignedUser = await db.collection("user").findOne(
    {
      _id: new ObjectId(assignedUserId),
      householdId,
      participatesAsMember: { $ne: false },
    },
    { projection: { _id: 1 } },
  );

  if (!assignedUser) {
    redirectToChoreManagement("Choose a member of your household.");
  }

  await db.collection("chores").insertOne({
    householdId,
    description,
    user: assignedUser._id.toHexString(),
    status: "pending",
    type: choreType,
    deadline,
    imageurl: "",
  });

  refreshChorePages();
  redirectToChoreManagement("Chore added and assigned.");
}

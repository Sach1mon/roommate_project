import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";

const choreTypes = ["weekly", "monthly"];

export function isChoreType(value) {
  return choreTypes.includes(value);
}

export function readFormValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

export function redirectToChoreManagement(message) {
  redirect(
    `/my-page?choreMessage=${encodeURIComponent(message)}#chore-management`,
  );
}

export async function requireAdmin() {
  const currentUser = await requireCurrentUser();
  const householdId = currentUser.user.householdId;

  if (
    currentUser.user.role !== "admin" ||
    !householdId ||
    !ObjectId.isValid(householdId)
  ) {
    redirect("/dashboard");
  }

  const householdObjectId = new ObjectId(householdId);
  const household = await db
    .collection("households")
    .findOne({ _id: householdObjectId });

  if (!household) {
    redirect("/dashboard");
  }

  return {
    household,
    householdId,
    householdObjectId,
  };
}

export function refreshChorePages() {
  revalidatePath("/dashboard");
  revalidatePath("/my-page");
}

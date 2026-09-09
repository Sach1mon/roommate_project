import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth.js";
import { db } from "@/lib/db.js";

export async function requireCurrentUser() {
  const session = await getSession();

  if (!session || !ObjectId.isValid(session.user.id)) {
    redirect("/");
  }

  const userObjectId = new ObjectId(session.user.id);
  const user = await db.collection("user").findOne({ _id: userObjectId });

  if (!user) {
    redirect("/");
  }

  return {
    session,
    user,
    userObjectId,
  };
}

export async function requireHouseholdAdmin() {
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
    ...currentUser,
    household,
    householdId,
    householdObjectId,
  };
}

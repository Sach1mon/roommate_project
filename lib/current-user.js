import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth.js";
import { db } from "@/lib/db.js";
import { getHouseUser } from "@/lib/house-users.js";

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

export async function requireHouseholdMember(householdId) {
  const currentUser = await requireCurrentUser();

  if (!ObjectId.isValid(householdId)) {
    redirect("/dashboard");
  }

  const householdObjectId = new ObjectId(householdId);
  const household = await db
    .collection("households")
    .findOne({ _id: householdObjectId });

  if (!household) {
    redirect("/dashboard");
  }

  const userId = currentUser.userObjectId.toHexString();
  const houseUser = await getHouseUser({ householdId, userId });

  if (!houseUser) {
    redirect("/dashboard");
  }

  return {
    ...currentUser,
    houseUser,
    household,
    householdId,
    householdObjectId,
    isHost: household.userId === userId,
  };
}

export async function requireHouseholdAdmin(householdId) {
  const householdContext = await requireHouseholdMember(householdId);

  if (!householdContext.isHost) {
    redirect(`/dashboard?householdId=${householdId}`);
  }

  return householdContext;
}

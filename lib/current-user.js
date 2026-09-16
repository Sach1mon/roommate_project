import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth.js";
import { db } from "@/lib/db.js";
import { getHouseUser } from "@/lib/house-users.js";
import { getCanonicalObjectIdString } from "@/lib/utils/object-id.js";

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
  const canonicalHouseholdId = getCanonicalObjectIdString(householdId);

  if (!canonicalHouseholdId) {
    redirect("/dashboard");
  }

  const householdObjectId = new ObjectId(canonicalHouseholdId);
  const household = await db
    .collection("households")
    .findOne({ _id: householdObjectId });

  if (!household) {
    redirect("/dashboard");
  }

  const userId = currentUser.userObjectId.toHexString();
  const houseUser = await getHouseUser({
    householdId: canonicalHouseholdId,
    userId,
  });

  if (!houseUser) {
    redirect("/dashboard");
  }

  return {
    ...currentUser,
    houseUser,
    household,
    householdId: canonicalHouseholdId,
    householdObjectId,
    isHost: household.userId === userId,
  };
}

export async function requireHouseholdAdmin(householdId) {
  const householdContext = await requireHouseholdMember(householdId);

  if (!householdContext.isHost) {
    redirect(`/dashboard?householdId=${householdContext.householdId}`);
  }

  return householdContext;
}

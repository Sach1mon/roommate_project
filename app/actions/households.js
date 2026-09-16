"use server";

import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";

import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { houseUsersCollectionName } from "@/lib/house-users.js";

function readFormValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

export async function createHouseholdAction(previousState, formData) {
  const currentUser = await requireCurrentUser();
  const userId = currentUser.userObjectId.toHexString();
  const [existingHouseUser, hostedHousehold] = await Promise.all([
    db.collection(houseUsersCollectionName).findOne(
      { userId },
      { projection: { _id: 1 } },
    ),
    db.collection("households").findOne(
      { userId },
      { projection: { _id: 1 } },
    ),
  ]);

  if (existingHouseUser && !hostedHousehold) {
    redirect("/dashboard");
  }

  const name = readFormValue(formData, "name");

  if (!name) {
    return { messageKey: "household.nameRequired" };
  }

  if (name.length > 100) {
    return { messageKey: "household.nameTooLong" };
  }

  const households = db.collection("households");
  const householdResult = await households.insertOne({
    name,
    rules: "",
    userId,
    choreAssignmentsRotatedAt: {
      weekly: null,
      monthly: null,
    },
  });
  const householdId = householdResult.insertedId.toHexString();
  let houseUserResult;

  try {
    houseUserResult = await db.collection(houseUsersCollectionName).insertOne({
      householdId,
      userId,
      participatesAsMember: true,
      rating: 50,
      appliedRatingEvents: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  } catch (error) {
    console.error("The household host could not be added.", error);
  }

  if (!houseUserResult?.insertedId) {
    await households.deleteOne({ _id: householdResult.insertedId });

    return { messageKey: "household.createFailed" };
  }

  redirect(`/dashboard?householdId=${householdId}`);
}

export async function joinHouseholdAction(previousState, formData) {
  const currentUser = await requireCurrentUser();
  const userId = currentUser.userObjectId.toHexString();

  const existingHouseUser = await db
    .collection(houseUsersCollectionName)
    .findOne({ userId }, { projection: { _id: 1 } });

  if (existingHouseUser) {
    redirect("/dashboard");
  }

  const householdId = readFormValue(formData, "householdId");

  if (!ObjectId.isValid(householdId)) {
    return { messageKey: "household.notFound" };
  }

  const householdObjectId = new ObjectId(householdId);
  const households = db.collection("households");
  const household = await households.findOne(
    { _id: householdObjectId },
    { projection: { _id: 1 } },
  );

  if (!household) {
    return { messageKey: "household.notFound" };
  }

  let houseUserResult;

  try {
    houseUserResult = await db.collection(houseUsersCollectionName).insertOne({
      householdId,
      userId,
      participatesAsMember: true,
      rating: 50,
      appliedRatingEvents: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  } catch (error) {
    if (error?.code !== 11000) {
      console.error("The household member could not be added.", error);
    }
  }

  if (!houseUserResult?.insertedId) {
    return { messageKey: "household.joinFailed" };
  }

  redirect(`/dashboard?householdId=${householdId}`);
}

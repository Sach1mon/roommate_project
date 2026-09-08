"use server";

import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth.js";
import { db } from "@/lib/db.js";

function readFormValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

async function getCurrentUser() {
  const session = await getSession();

  if (!session || !ObjectId.isValid(session.user.id)) {
    redirect("/");
  }

  const objectId = new ObjectId(session.user.id);
  const user = await db.collection("user").findOne({ _id: objectId });

  if (!user) {
    redirect("/");
  }

  return {
    id: session.user.id,
    objectId,
    user,
  };
}

export async function createHouseholdAction(previousState, formData) {
  const currentUser = await getCurrentUser();

  if (currentUser.user.householdId) {
    redirect("/dashboard");
  }

  const name = readFormValue(formData, "name");

  if (!name) {
    return { message: "Enter a household name." };
  }

  const households = db.collection("households");
  const users = db.collection("user");
  const householdResult = await households.insertOne({
    name,
    members: [currentUser.id],
    rules: "",
  });
  const householdId = householdResult.insertedId.toHexString();
  const userResult = await users.updateOne(
    {
      _id: currentUser.objectId,
      householdId: null,
    },
    {
      $set: {
        householdId,
        rating:
          typeof currentUser.user.rating === "number"
            ? currentUser.user.rating
            : 50,
        role: "admin",
        updatedAt: new Date(),
      },
    },
  );

  if (userResult.modifiedCount !== 1) {
    await households.deleteOne({ _id: householdResult.insertedId });

    return { message: "Your household could not be created. Try again." };
  }

  redirect("/dashboard");
}

export async function joinHouseholdAction(previousState, formData) {
  const currentUser = await getCurrentUser();

  if (currentUser.user.householdId) {
    redirect("/dashboard");
  }

  const householdId = readFormValue(formData, "householdId");

  if (!ObjectId.isValid(householdId)) {
    return { message: "Household not found. Check the ID and try again." };
  }

  const householdObjectId = new ObjectId(householdId);
  const households = db.collection("households");
  const users = db.collection("user");
  const householdResult = await households.updateOne(
    { _id: householdObjectId },
    { $addToSet: { members: currentUser.id } },
  );

  if (householdResult.matchedCount !== 1) {
    return { message: "Household not found. Check the ID and try again." };
  }

  const userResult = await users.updateOne(
    {
      _id: currentUser.objectId,
      householdId: null,
    },
    {
      $set: {
        householdId,
        rating:
          typeof currentUser.user.rating === "number"
            ? currentUser.user.rating
            : 50,
        role: "user",
        updatedAt: new Date(),
      },
    },
  );

  if (userResult.modifiedCount !== 1) {
    await households.updateOne(
      { _id: householdObjectId },
      { $pull: { members: currentUser.id } },
    );

    return { message: "You could not join the household. Try again." };
  }

  redirect("/dashboard");
}

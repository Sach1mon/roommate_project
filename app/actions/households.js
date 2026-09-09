"use server";

import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";

import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";

function readFormValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

export async function createHouseholdAction(previousState, formData) {
  const currentUser = await requireCurrentUser();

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
    rules: "",
    choreAssignmentsRotatedAt: {
      weekly: null,
      monthly: null,
    },
  });
  const householdId = householdResult.insertedId.toHexString();
  const userResult = await users.updateOne(
    {
      _id: currentUser.userObjectId,
      householdId: null,
    },
    {
      $set: {
        householdId,
        participatesAsMember: true,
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
  const currentUser = await requireCurrentUser();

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
  const household = await households.findOne(
    { _id: householdObjectId },
    { projection: { _id: 1 } },
  );

  if (!household) {
    return { message: "Household not found. Check the ID and try again." };
  }

  const userResult = await users.updateOne(
    {
      _id: currentUser.userObjectId,
      householdId: null,
    },
    {
      $set: {
        householdId,
        participatesAsMember: true,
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
    return { message: "You could not join the household. Try again." };
  }

  redirect("/dashboard");
}

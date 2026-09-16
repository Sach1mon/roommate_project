"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";

const maximumRulesLength = 2000;

function redirectToHouseRules(result, householdId) {
  redirect(
    `/dashboard?householdId=${householdId}&rules=${result}#house-rules`,
  );
}

export async function updateHouseholdRulesAction(formData) {
  const householdId = formData.get("householdId");
  const { household, householdObjectId } =
    await requireHouseholdAdmin(householdId);
  const submittedRules = formData.get("rules");

  if (typeof submittedRules !== "string") {
    redirectToHouseRules("invalid", householdId);
  }

  const rules = submittedRules.trim();

  if (rules.length > maximumRulesLength) {
    redirectToHouseRules("too-long", householdId);
  }

  if (rules === (household.rules || "")) {
    redirectToHouseRules("unchanged", householdId);
  }

  const result = await db.collection("households").updateOne(
    { _id: householdObjectId },
    {
      $set: {
        rules,
        updatedAt: new Date(),
      },
    },
  );

  if (result.modifiedCount !== 1) {
    redirectToHouseRules("error", householdId);
  }

  revalidatePath("/dashboard");
  redirectToHouseRules("updated", householdId);
}

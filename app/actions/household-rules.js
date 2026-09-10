"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireHouseholdAdmin } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";

const maximumRulesLength = 2000;

function redirectToHouseRules(result) {
  redirect(`/dashboard?rules=${result}#house-rules`);
}

export async function updateHouseholdRulesAction(formData) {
  const { household, householdObjectId } = await requireHouseholdAdmin();
  const submittedRules = formData.get("rules");

  if (typeof submittedRules !== "string") {
    redirectToHouseRules("invalid");
  }

  const rules = submittedRules.trim();

  if (rules.length > maximumRulesLength) {
    redirectToHouseRules("too-long");
  }

  if (rules === (household.rules || "")) {
    redirectToHouseRules("unchanged");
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
    redirectToHouseRules("error");
  }

  revalidatePath("/dashboard");
  redirectToHouseRules("updated");
}

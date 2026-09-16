"use server";

import { ObjectId } from "mongodb";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { getUserHouseholdCapabilities } from "@/lib/house-users.js";
import {
  getNotificationSettings,
  getVisibleNotificationSettingGroups,
} from "@/lib/utils/notification-settings.js";

export async function markNotificationReadAction(formData) {
  const { userObjectId } = await requireCurrentUser();
  const notificationId = formData.get("notificationId");

  if (typeof notificationId !== "string" || !ObjectId.isValid(notificationId)) {
    return;
  }

  await db.collection("notifications").updateOne(
    {
      _id: new ObjectId(notificationId),
      userId: userObjectId.toHexString(),
    },
    {
      $set: {
        read: true,
      },
    },
  );

  refresh();
}

export async function updateNotificationSettingsAction(formData) {
  const { user, userObjectId } = await requireCurrentUser();
  const householdId = formData.get("householdId");
  const selectedHouseholdQuery =
    typeof householdId === "string" && householdId
      ? `&householdId=${encodeURIComponent(householdId)}`
      : "";
  const updatedSettings = getNotificationSettings(user.notificationSettings);
  const capabilities = await getUserHouseholdCapabilities(
    userObjectId.toHexString(),
  );
  const settingGroups = getVisibleNotificationSettingGroups(capabilities);
  const visibleSettings = Object.values(settingGroups).flat();

  for (const setting of visibleSettings) {
    updatedSettings[setting.key] = formData.get(setting.key) === "on";
  }

  await db.collection("user").updateOne(
    { _id: userObjectId },
    {
      $set: {
        notificationSettings: updatedSettings,
        updatedAt: new Date(),
      },
    },
  );

  redirect(`/settings?notifications=updated${selectedHouseholdQuery}`);
}

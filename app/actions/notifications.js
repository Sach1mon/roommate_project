"use server";

import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth.js";
import {
  getNotificationSettings,
  getVisibleNotificationSettings,
} from "@/lib/notifications.js";
import { db } from "@/lib/db.js";

async function getCurrentUser() {
  const session = await getSession();

  if (!session || !ObjectId.isValid(session.user.id)) {
    redirect("/");
  }

  const userId = new ObjectId(session.user.id);
  const user = await db.collection("user").findOne({ _id: userId });

  if (!user) {
    redirect("/");
  }

  return { user, userId };
}

export async function markNotificationReadAction(formData) {
  const { userId } = await getCurrentUser();
  const notificationId = formData.get("notificationId");

  if (typeof notificationId !== "string" || !ObjectId.isValid(notificationId)) {
    return;
  }

  await db.collection("notifications").updateOne(
    {
      _id: new ObjectId(notificationId),
      userId: userId.toHexString(),
    },
    {
      $set: {
        read: true,
      },
    },
  );
}

export async function updateNotificationSettingsAction(formData) {
  const { user, userId } = await getCurrentUser();
  const updatedSettings = getNotificationSettings(user.notificationSettings);
  const visibleSettings = getVisibleNotificationSettings(user.role);

  for (const setting of visibleSettings) {
    updatedSettings[setting.key] = formData.get(setting.key) === "on";
  }

  await db.collection("user").updateOne(
    { _id: userId },
    {
      $set: {
        notificationSettings: updatedSettings,
        updatedAt: new Date(),
      },
    },
  );

  redirect("/settings?notifications=updated");
}

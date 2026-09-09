import { db } from "@/lib/db.js";

function notificationIsEnabled(user, settingName) {
  return user.notificationSettings?.[settingName] !== false;
}

export async function notifyUser({ message, settingName, type, user }) {
  if (!user || !notificationIsEnabled(user, settingName)) {
    return;
  }

  try {
    await db.collection("notifications").insertOne({
      userId: user._id.toHexString(),
      type,
      message,
      createdAt: new Date(),
      read: false,
    });
  } catch (error) {
    console.error("A user notification could not be created.", error);
  }
}

export async function notifyHouseholdAdmins({
  householdId,
  message,
  settingName,
  type,
}) {
  try {
    const administrators = await db
      .collection("user")
      .find(
        { householdId, role: "admin" },
        { projection: { notificationSettings: 1 } },
      )
      .toArray();
    const notifications = administrators
      .filter((administrator) =>
        notificationIsEnabled(administrator, settingName),
      )
      .map((administrator) => ({
        userId: administrator._id.toHexString(),
        type,
        message,
        createdAt: new Date(),
        read: false,
      }));

    if (notifications.length) {
      await db.collection("notifications").insertMany(notifications);
    }
  } catch (error) {
    console.error("Administrator notifications could not be created.", error);
  }
}

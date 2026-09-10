import { db } from "@/lib/db.js";

function notificationIsEnabled(user, settingName) {
  if (!settingName) {
    return true;
  }

  return user.notificationSettings?.[settingName] !== false;
}

export async function notifyUsers({ message, settingName, type, users }) {
  const seenUserIds = new Set();
  const notifications = users
    .filter((user) => user && notificationIsEnabled(user, settingName))
    .map((user) => user._id?.toHexString?.() || "")
    .filter((userId) => {
      if (!userId || seenUserIds.has(userId)) {
        return false;
      }

      seenUserIds.add(userId);
      return true;
    })
    .map((userId) => ({
      userId,
      type,
      message,
      createdAt: new Date(),
      read: false,
    }));

  if (!notifications.length) {
    return;
  }

  try {
    await db.collection("notifications").insertMany(notifications);
  } catch (error) {
    console.error("User notifications could not be created.", error);
  }
}

export async function notifyUser({ message, settingName, type, user }) {
  await notifyUsers({ message, settingName, type, users: [user] });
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
    await notifyUsers({
      message,
      settingName,
      type,
      users: administrators,
    });
  } catch (error) {
    console.error("Administrator notifications could not be created.", error);
  }
}

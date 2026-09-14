import { db } from "./db.js";
import { translate } from "./i18n/translate.js";

function notificationIsEnabled(user, settingName) {
  if (!settingName) {
    return true;
  }

  return user.notificationSettings?.[settingName] !== false;
}

export async function notifyUsers({
  message,
  messageKey,
  messageParams,
  settingName,
  type,
  users,
}) {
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
    .map((userId) => {
      const resolvedMessage =
        message || translate("en", messageKey, messageParams);

      return {
        userId,
        type,
        message: resolvedMessage,
        ...(messageKey ? { messageKey, messageParams: messageParams || {} } : {}),
        createdAt: new Date(),
        read: false,
      };
    });

  if (!notifications.length) {
    return;
  }

  try {
    await db.collection("notifications").insertMany(notifications);
  } catch (error) {
    console.error("User notifications could not be created.", error);
  }
}

export async function notifyUser({
  message,
  messageKey,
  messageParams,
  settingName,
  type,
  user,
}) {
  await notifyUsers({
    message,
    messageKey,
    messageParams,
    settingName,
    type,
    users: [user],
  });
}

export async function notifyHouseholdAdmins({
  householdId,
  message,
  messageKey,
  messageParams,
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
      messageKey,
      messageParams,
      settingName,
      type,
      users: administrators,
    });
  } catch (error) {
    console.error("Administrator notifications could not be created.", error);
  }
}

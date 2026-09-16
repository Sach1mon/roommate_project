import { ObjectId } from "mongodb";

import { db } from "./db.js";
import { getHouseUserProfile } from "./house-users.js";
import { translate } from "./i18n/translate.js";

function notificationIsEnabled(user, settingName) {
  if (!settingName) {
    return true;
  }

  return user.notificationSettings?.[settingName] !== false;
}

  // Teacher: 여러 filter·map 안에서 Set까지 갱신합니다. 알림 끈 사용자와 중복 사용자를 섞어 중간 배열을 써 보고, AI에게 조건별 continue를 쓰는 for...of 한 번으로 풀어 달라고 요청해 보기.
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
    if (!ObjectId.isValid(householdId)) {
      return;
    }

    const household = await db.collection("households").findOne(
      { _id: new ObjectId(householdId) },
      { projection: { userId: 1 } },
    );
    const administrator = household
      ? await getHouseUserProfile({
          householdId,
          userId: household.userId,
        })
      : null;

    await notifyUsers({
      message,
      messageKey,
      messageParams,
      settingName,
      type,
      users: [administrator],
    });
  } catch (error) {
    console.error("Administrator notifications could not be created.", error);
  }
}

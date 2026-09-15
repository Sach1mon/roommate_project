import { ObjectId } from "mongodb";

import { db } from "./db.js";
import { translate } from "./i18n/translate.js";
import { formatDate } from "./utils/display.js";
import {
  getChoreDeadlineReminderKey,
  getChoreDeadlineReminderWindowEnd,
  getChorePeriodStart,
  getChoreReassignmentReminderKey,
} from "./utils/chore-schedule.js";
import { getNotificationSettings } from "./utils/notification-settings.js";

const choreTypes = ["weekly", "monthly"];

async function insertNotificationOnce({
  createdAt,
  deduplicationKey,
  message,
  messageKey,
  messageParams,
  type,
  userId,
}) {
  const notifications = db.collection("notifications");

  try {
    await notifications.updateOne(
      { userId, deduplicationKey },
      {
        $setOnInsert: {
          userId,
          type,
          message: message || translate("en", messageKey, messageParams),
          ...(messageKey
            ? { messageKey, messageParams: messageParams || {} }
            : {}),
          deduplicationKey,
          createdAt,
          read: false,
        },
      },
      { upsert: true },
    );
  } catch (error) {
    if (error?.code !== 11000) {
      throw error;
    }
  }
}

async function createChoreDeadlineReminders({ now, user, userId }) {
  const chores = await db
    .collection("chores")
    .find(
      {
        householdId: user.householdId,
        user: userId,
        status: "pending",
        deadline: { $lte: getChoreDeadlineReminderWindowEnd(now) },
      },
      { projection: { deadline: 1, description: 1 } },
    )
    .sort({ deadline: 1 })
    .toArray();

  await Promise.all(
    chores.map((chore) =>
      insertNotificationOnce({
        createdAt: now,
        deduplicationKey: getChoreDeadlineReminderKey(
          chore._id.toHexString(),
          chore.deadline,
        ),
        messageKey: "notifications.choreDeadline",
        message: `Reminder: "${chore.description}" has a deadline of ${formatDate(chore.deadline)}.`,
        messageParams: {
          deadline: chore.deadline.toISOString(),
          description: chore.description,
        },
        type: "chore_deadline",
        userId,
      }),
    ),
  );
}

async function createChoreReassignmentReminders({ now, user, userId }) {
  const householdObjectId = new ObjectId(user.householdId);
  const [household, householdChoreTypes] = await Promise.all([
    db.collection("households").findOne(
      { _id: householdObjectId },
      { projection: { choreAssignmentsRotatedAt: 1 } },
    ),
    db.collection("chores").distinct("type", {
      householdId: user.householdId,
    }),
  ]);

  if (!household) {
    return;
  }

  const reminders = choreTypes
    .filter((choreType) => householdChoreTypes.includes(choreType))
    .map((choreType) => {
      const periodStart = getChorePeriodStart(choreType, now);
      const lastRotation = household.choreAssignmentsRotatedAt?.[choreType];

      if (lastRotation instanceof Date && lastRotation >= periodStart) {
        return null;
      }

      return insertNotificationOnce({
        createdAt: now,
        deduplicationKey: getChoreReassignmentReminderKey(
          user.householdId,
          choreType,
          periodStart,
        ),
        messageKey:
          choreType === "weekly"
            ? "notifications.weeklyReassignment"
            : "notifications.monthlyReassignment",
        type: "chore_reassignment_reminder",
        userId,
      });
    })
    .filter(Boolean);

  await Promise.all(reminders);
}

async function createScheduledNotificationsForUser(user, now) {
  if (
    !user?.householdId ||
    !ObjectId.isValid(user.householdId) ||
    typeof user._id?.toHexString !== "function"
  ) {
    return false;
  }

  const notificationSettings = getNotificationSettings(
    user.notificationSettings,
  );
  const userId = user._id.toHexString();
  const reminderTasks = [];
  const hasReminderWork =
    (user.participatesAsMember !== false &&
      notificationSettings.choreDeadlines) ||
    (user.role === "admin" &&
      notificationSettings.choreReassignmentReminders);

  if (!hasReminderWork) {
    return false;
  }

  if (
    user.participatesAsMember !== false &&
    notificationSettings.choreDeadlines
  ) {
    reminderTasks.push(createChoreDeadlineReminders({ now, user, userId }));
  }

  if (user.role === "admin" && notificationSettings.choreReassignmentReminders) {
    reminderTasks.push(
      createChoreReassignmentReminders({ now, user, userId }),
    );
  }

  await Promise.all(reminderTasks);

  return true;
}

export async function createScheduledNotifications(now = new Date()) {
  const users = db.collection("user").find(
    { householdId: { $type: "string" } },
    {
      projection: {
        householdId: 1,
        notificationSettings: 1,
        participatesAsMember: 1,
        role: 1,
      },
    },
  );
  const result = {
    failedUserCount: 0,
    processedUserCount: 0,
    skippedUserCount: 0,
  };

  // Teacher: users는 toArray 결과가 아니라 MongoDB 커서라 for await로 순회합니다. 배열에 모두 담는 방식과 메모리·실행 흐름을 비교하고, 사용자별 try/catch가 다음 사용자 처리를 계속하게 하는 이유를 확인해 보기.
  for await (const user of users) {
    try {
      const userWasProcessed = await createScheduledNotificationsForUser(
        user,
        now,
      );

      if (userWasProcessed) {
        result.processedUserCount += 1;
      } else {
        result.skippedUserCount += 1;
      }
    } catch (error) {
      result.failedUserCount += 1;
      console.error(
        `Scheduled notifications failed for user ${user._id.toHexString()}.`,
        error,
      );
    }
  }

  return result;
}

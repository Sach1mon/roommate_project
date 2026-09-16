import { db } from "./db.js";
import { houseUsersCollectionName } from "./house-users.js";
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
  householdId,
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
          householdId,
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

async function createChoreDeadlineReminders({ householdId, now, userId }) {
  const chores = await db
    .collection("chores")
    .find(
      {
        householdId,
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
        householdId,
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

async function createChoreReassignmentReminders({
  household,
  householdId,
  now,
  userId,
}) {
  const householdChoreTypes = await db.collection("chores").distinct("type", {
    householdId,
  });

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
          householdId,
          choreType,
          periodStart,
        ),
        householdId,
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
  if (typeof user?._id?.toHexString !== "function") {
    return false;
  }

  const notificationSettings = getNotificationSettings(
    user.notificationSettings,
  );
  const userId = user._id.toHexString();
  const [participatingHouseUsers, hostedHouseholds] = await Promise.all([
    notificationSettings.choreDeadlines
      ? db
          .collection(houseUsersCollectionName)
          .find(
            { userId, participatesAsMember: { $ne: false } },
            { projection: { householdId: 1 } },
          )
          .toArray()
      : [],
    notificationSettings.choreReassignmentReminders
      ? db
          .collection("households")
          .find(
            { userId },
            { projection: { choreAssignmentsRotatedAt: 1 } },
          )
          .toArray()
      : [],
  ]);
  const reminderTasks = participatingHouseUsers.map((houseUser) =>
    createChoreDeadlineReminders({
      householdId: houseUser.householdId,
      now,
      userId,
    }),
  );

  for (const household of hostedHouseholds) {
    reminderTasks.push(
      createChoreReassignmentReminders({
        household,
        householdId: household._id.toHexString(),
        now,
        userId,
      }),
    );
  }

  if (!reminderTasks.length) {
    return false;
  }

  await Promise.all(reminderTasks);

  return true;
}

export async function createScheduledNotifications(now = new Date()) {
  const users = db.collection("user").find(
    {},
    { projection: { notificationSettings: 1 } },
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

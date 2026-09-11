import { ObjectId } from "mongodb";

import { db } from "@/lib/db.js";
import { formatDate } from "@/lib/utils/display.js";
import {
  getChoreDeadlineReminderKey,
  getChoreDeadlineReminderWindowEnd,
  getChorePeriodStart,
  getChoreReassignmentReminderKey,
} from "@/lib/utils/chore-schedule.js";
import { getNotificationSettings } from "@/lib/utils/notification-settings.js";

const choreTypes = ["weekly", "monthly"];
const notificationCheckIntervalMilliseconds = 5 * 60 * 1000;

async function insertNotificationOnce({
  createdAt,
  deduplicationKey,
  message,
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
          message,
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
        message: `Reminder: "${chore.description}" has a deadline of ${formatDate(chore.deadline)}.`,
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

      const scheduleName = choreType === "weekly" ? "Weekly" : "Monthly";

      return insertNotificationOnce({
        createdAt: now,
        deduplicationKey: getChoreReassignmentReminderKey(
          user.householdId,
          choreType,
          periodStart,
        ),
        message: `${scheduleName} chores need to be reassigned for the next household schedule.`,
        type: "chore_reassignment_reminder",
        userId,
      });
    })
    .filter(Boolean);

  await Promise.all(reminders);
}

export async function ensureScheduledNotifications(user, now = new Date()) {
  if (
    !user?.householdId ||
    !ObjectId.isValid(user.householdId) ||
    typeof user._id?.toHexString !== "function"
  ) {
    return;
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
    return;
  }

  const nextCheckCutoff = new Date(
    now.getTime() - notificationCheckIntervalMilliseconds,
  );
  const checkClaim = await db.collection("user").updateOne(
    {
      _id: user._id,
      $or: [
        { scheduledNotificationsCheckedAt: { $exists: false } },
        { scheduledNotificationsCheckedAt: { $lte: nextCheckCutoff } },
      ],
    },
    {
      $set: { scheduledNotificationsCheckedAt: now },
    },
  );

  if (checkClaim.modifiedCount !== 1) {
    return;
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

  try {
    await Promise.all(reminderTasks);
  } catch (error) {
    console.error("Scheduled notifications could not be created.", error);
  }
}

import assert from "node:assert/strict";
import test from "node:test";

import { buildNotificationDocuments } from "./notifications.js";

function user(userId, notificationSettings = {}) {
  return {
    _id: {
      toHexString() {
        return userId;
      },
    },
    notificationSettings,
  };
}

test("builds one household-scoped notification per enabled user", () => {
  const createdAt = new Date("2026-09-16T00:00:00.000Z");
  const enabledUser = user("user-1");
  const notifications = buildNotificationDocuments({
    createdAt,
    householdId: "ABCDEFABCDEFABCDEFABCDEF",
    messageKey: "notifications.ratingChanged",
    messageParams: { rating: 75 },
    settingName: "ratingChanges",
    type: "rating_changed",
    users: [
      enabledUser,
      enabledUser,
      user("user-2", { ratingChanges: false }),
      null,
    ],
  });

  assert.equal(notifications.length, 1);
  assert.deepEqual(notifications[0], {
    userId: "user-1",
    householdId: "abcdefabcdefabcdefabcdef",
    type: "rating_changed",
    message: "Your household rating changed to 75.",
    messageKey: "notifications.ratingChanged",
    messageParams: { rating: 75 },
    createdAt,
    read: false,
  });
});

test("supports account notifications without a household", () => {
  const [notification] = buildNotificationDocuments({
    message: "Account updated.",
    type: "account_updated",
    users: [user("user-1")],
  });

  assert.equal(Object.hasOwn(notification, "householdId"), false);
});

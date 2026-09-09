import assert from "node:assert/strict";
import test from "node:test";

import {
  getDisabledNotificationTypes,
  getNotificationSettings,
  getVisibleNotificationSettingGroups,
} from "./notification-settings.js";

test("notification settings default to enabled", () => {
  const settings = getNotificationSettings({ newPosts: false });

  assert.equal(settings.newPosts, false);
  assert.equal(settings.ratingChanges, true);
});

test("mentions cannot be disabled", () => {
  const disabledTypes = getDisabledNotificationTypes({
    mention: false,
    newPosts: false,
  });

  assert.ok(disabledTypes.includes("new_post"));
  assert.ok(!disabledTypes.includes("mention"));
});

test("participating administrators see member and admin settings", () => {
  const groups = getVisibleNotificationSettingGroups({
    participatesAsMember: true,
    role: "admin",
  });

  assert.ok(groups.user.length > 0);
  assert.ok(groups.administrator.length > 0);
  assert.ok(groups.household.length > 0);
});

test("admin-only accounts do not see member activity settings", () => {
  const groups = getVisibleNotificationSettingGroups({
    participatesAsMember: false,
    role: "admin",
  });

  assert.equal(groups.user.length, 0);
  assert.ok(groups.administrator.length > 0);
  assert.ok(groups.household.length > 0);
});

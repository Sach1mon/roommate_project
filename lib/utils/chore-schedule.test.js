import assert from "node:assert/strict";
import test from "node:test";

import {
  advanceChoreDeadline,
  getChoreDeadlineReminderKey,
  getChoreDeadlineReminderWindowEnd,
  getChorePeriodStart,
  getChoreReassignmentReminderKey,
  getOverdueChoreRatingEventId,
  isOverdueUnfinishedChore,
} from "./chore-schedule.js";

test("advances a weekly deadline until it is in the future", () => {
  const deadline = new Date("2026-09-01T00:00:00.000Z");
  const now = new Date("2026-09-11T00:00:00.000Z");

  assert.deepEqual(
    advanceChoreDeadline(deadline, "weekly", now),
    new Date("2026-09-15T00:00:00.000Z"),
  );
});

test("clamps a monthly deadline to the last day of a shorter month", () => {
  const deadline = new Date("2027-01-31T00:00:00.000Z");
  const now = new Date("2027-02-01T00:00:00.000Z");

  assert.deepEqual(
    advanceChoreDeadline(deadline, "monthly", now),
    new Date("2027-02-28T00:00:00.000Z"),
  );
});

test("uses a seven-day chore deadline reminder window", () => {
  const now = new Date("2026-09-10T06:00:00.000Z");

  assert.equal(
    getChoreDeadlineReminderWindowEnd(now).toISOString(),
    "2026-09-17T06:00:00.000Z",
  );
});

test("starts a weekly chore period on Monday at midnight UTC", () => {
  const wednesday = new Date("2026-09-09T14:30:00.000Z");

  assert.equal(
    getChorePeriodStart("weekly", wednesday).toISOString(),
    "2026-09-07T00:00:00.000Z",
  );
});

test("starts a monthly chore period on the first at midnight UTC", () => {
  const date = new Date("2026-09-19T14:30:00.000Z");

  assert.equal(
    getChorePeriodStart("monthly", date).toISOString(),
    "2026-09-01T00:00:00.000Z",
  );
});

test("builds a deadline reminder key from the chore and deadline", () => {
  assert.equal(
    getChoreDeadlineReminderKey(
      "chore-123",
      new Date("2026-09-13T23:59:59.999Z"),
    ),
    "chore-deadline:chore-123:2026-09-13T23:59:59.999Z",
  );
});

test("identifies only overdue pending chores for automatic ratings", () => {
  const now = new Date("2026-09-14T00:00:00.000Z");
  const overdueDeadline = new Date("2026-09-13T23:59:59.999Z");
  const futureDeadline = new Date("2026-09-20T23:59:59.999Z");

  assert.equal(
    isOverdueUnfinishedChore(
      { deadline: overdueDeadline, status: "pending" },
      now,
    ),
    true,
  );
  assert.equal(
    isOverdueUnfinishedChore(
      { deadline: overdueDeadline, status: "completed" },
      now,
    ),
    false,
  );
  assert.equal(
    isOverdueUnfinishedChore(
      { deadline: overdueDeadline, status: "pending_review" },
      now,
    ),
    false,
  );
  assert.equal(
    isOverdueUnfinishedChore(
      { deadline: futureDeadline, status: "pending" },
      now,
    ),
    false,
  );
});

test("builds one stable automatic rating event per chore deadline", () => {
  assert.equal(
    getOverdueChoreRatingEventId(
      "chore-123",
      new Date("2026-09-13T23:59:59.999Z"),
    ),
    "overdue-chore-rating:chore-123:2026-09-13T23:59:59.999Z",
  );
});

test("builds a reassignment key for one household schedule period", () => {
  assert.equal(
    getChoreReassignmentReminderKey(
      "household-123",
      "weekly",
      new Date("2026-09-07T00:00:00.000Z"),
    ),
    "chore-reassignment:household-123:weekly:2026-09-07T00:00:00.000Z",
  );
});

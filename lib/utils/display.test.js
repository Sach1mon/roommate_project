import assert from "node:assert/strict";
import test from "node:test";

import { formatDate, getChoreStatusLabel } from "./display.js";

test("formats dates for the selected language without changing UTC behavior", () => {
  const date = new Date("2026-09-14T23:30:00.000Z");

  assert.equal(formatDate(date, "en"), "Sep 14, 2026");
  assert.equal(formatDate(date, "ko"), "2026. 9. 14.");
});

test("translates known chore statuses and preserves unknown statuses", () => {
  assert.equal(getChoreStatusLabel("pending_review", "ko"), "검토 대기");
  assert.equal(getChoreStatusLabel("archived", "ko"), "archived");
});

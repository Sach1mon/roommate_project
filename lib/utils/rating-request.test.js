import assert from "node:assert/strict";
import test from "node:test";

import {
  canSubmitRatingRequest,
  getNextRatingRequestDate,
} from "./rating-request.js";

test("sets the next roommate review date seven days after submission", () => {
  const submittedAt = new Date("2026-09-01T12:00:00.000Z");

  assert.equal(
    getNextRatingRequestDate(submittedAt).toISOString(),
    "2026-09-08T12:00:00.000Z",
  );
});

test("blocks another review of the same roommate before seven days", () => {
  const submittedAt = new Date("2026-09-01T12:00:00.000Z");
  const now = new Date("2026-09-08T11:59:59.999Z");

  assert.equal(canSubmitRatingRequest(submittedAt, now), false);
});

test("allows another review of the same roommate at the seven-day boundary", () => {
  const submittedAt = new Date("2026-09-01T12:00:00.000Z");
  const now = new Date("2026-09-08T12:00:00.000Z");

  assert.equal(canSubmitRatingRequest(submittedAt, now), true);
});

test("allows a review when no valid prior submission exists", () => {
  assert.equal(canSubmitRatingRequest(undefined), true);
  assert.equal(canSubmitRatingRequest("not-a-date"), true);
});

import assert from "node:assert/strict";
import test from "node:test";

import {
  getChoreCompletionId,
  mergeRecentChoreCompletions,
  recentChoreCompletionLimit,
} from "./chore-completion-history.js";

test("uses the rating application as the stable completion ID", () => {
  assert.equal(
    getChoreCompletionId({ ratingApplicationId: "chore-review:123" }),
    "chore-review:123",
  );
});

test("builds a stable ID for completed chores created before history support", () => {
  const chore = {
    _id: {
      toHexString() {
        return "chore-123";
      },
    },
    reviewedAt: new Date("2026-09-08T08:00:00.000Z"),
  };

  assert.equal(
    getChoreCompletionId(chore),
    "chore-completion:chore-123:2026-09-08T08:00:00.000Z",
  );
});

test("deduplicates, sorts, and limits recent chore completions", () => {
  const storedCompletions = Array.from(
    { length: recentChoreCompletionLimit + 5 },
    (_, index) => ({
      completionId: `completion-${index}`,
      reviewedAt: new Date(Date.UTC(2026, 8, 1, index)),
    }),
  );
  const currentCompletedChores = [
    {
      completionId: "completion-24",
      reviewedAt: new Date("2026-09-02T00:00:00.000Z"),
    },
  ];

  const completions = mergeRecentChoreCompletions(
    storedCompletions,
    currentCompletedChores,
  );

  assert.equal(completions.length, recentChoreCompletionLimit);
  assert.equal(completions[0].completionId, "completion-24");
  assert.equal(completions.at(-1).completionId, "completion-5");
});

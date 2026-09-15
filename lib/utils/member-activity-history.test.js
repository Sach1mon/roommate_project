import assert from "node:assert/strict";
import test from "node:test";

import {
  getChoreCompletionId,
  mergeRecentMemberActivities,
  recentMemberActivityLimit,
} from "./member-activity-history.js";

function objectId(value) {
  return {
    toHexString() {
      return value;
    },
  };
}

test("uses the rating application as the stable chore completion ID", () => {
  assert.equal(
    getChoreCompletionId({ ratingApplicationId: "chore-review:123" }),
    "chore-review:123",
  );
});

test("builds a stable ID for chores completed before history support", () => {
  const chore = {
    _id: objectId("chore-123"),
    reviewedAt: new Date("2026-09-08T08:00:00.000Z"),
  };

  assert.equal(
    getChoreCompletionId(chore),
    "chore-completion:chore-123:2026-09-08T08:00:00.000Z",
  );
});

test("combines chores and approved roommate reviews in recent order", () => {
  const storedCompletions = Array.from(
    { length: recentMemberActivityLimit + 5 },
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
  const roommateReviews = [
    {
      _id: objectId("review-1"),
      rating: 9,
      ratedUser: "member-2",
      reviewedAt: new Date("2026-09-03T00:00:00.000Z"),
      status: "approved",
    },
    {
      _id: objectId("review-2"),
      reviewedAt: new Date("2026-09-04T00:00:00.000Z"),
      status: "declined",
    },
  ];

  const activities = mergeRecentMemberActivities(
    storedCompletions,
    currentCompletedChores,
    roommateReviews,
  );

  assert.equal(activities.length, recentMemberActivityLimit);
  assert.equal(activities[0].activityId, "roommate-review:review-1");
  assert.equal(activities[0].activityType, "roommate-review");
  assert.equal(activities[1].activityId, "chore:completion-24");
  assert.equal(activities.at(-1).activityId, "chore:completion-6");
  assert.equal(
    activities.some(
      (activity) => activity.activityId === "roommate-review:review-2",
    ),
    false,
  );
});

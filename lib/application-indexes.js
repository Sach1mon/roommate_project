export async function createApplicationIndexes(database) {
  const indexTasks = [
    database.collection("user").createIndex(
      { username: 1 },
      {
        name: "unique_username",
        partialFilterExpression: { username: { $type: "string" } },
        unique: true,
      },
    ),
    database.collection("households").createIndex(
      { userId: 1, name: 1 },
      { name: "host_households" },
    ),
    database.collection("house_users").createIndex(
      { householdId: 1, userId: 1 },
      { name: "unique_household_member", unique: true },
    ),
    database.collection("house_users").createIndex(
      { userId: 1, householdId: 1 },
      { name: "user_households" },
    ),
    database.collection("house_users").createIndex(
      { householdId: 1, participatesAsMember: 1, createdAt: 1 },
      { name: "participating_household_members" },
    ),
    database.collection("chores").createIndex(
      { householdId: 1, user: 1, status: 1, deadline: 1 },
      { name: "member_chore_schedule" },
    ),
    database.collection("chores").createIndex(
      { householdId: 1, type: 1, deadline: 1 },
      { name: "household_chore_schedule" },
    ),
    database.collection("chores").createIndex(
      { householdId: 1, assignmentRotationId: 1 },
      {
        name: "active_chore_rotation",
        partialFilterExpression: {
          assignmentRotationId: { $type: "string" },
        },
      },
    ),
    database.collection("rating_requests").createIndex(
      { householdId: 1, status: 1, createdAt: 1 },
      { name: "pending_household_rating_requests" },
    ),
    database.collection("rating_requests").createIndex(
      {
        householdId: 1,
        reviewerUserId: 1,
        ratedUser: 1,
        createdAt: -1,
      },
      { name: "reviewer_rating_request_history" },
    ),
    database.collection("rating_requests").createIndex(
      {
        householdId: 1,
        reviewerUserId: 1,
        status: 1,
        reviewedAt: -1,
        _id: -1,
      },
      { name: "member_approved_submitted_rating_history" },
    ),
    database.collection("notifications").createIndex(
      { userId: 1, createdAt: -1, _id: -1 },
      { name: "user_notification_history" },
    ),
    database.collection("notifications").createIndex(
      { userId: 1, read: 1 },
      { name: "unread_user_notifications" },
    ),
    database.collection("notifications").createIndex(
      { userId: 1, deduplicationKey: 1 },
      {
        name: "unique_scheduled_notification",
        partialFilterExpression: {
          deduplicationKey: { $type: "string" },
        },
        unique: true,
      },
    ),
    database.collection("posts").createIndex(
      { householdId: 1, createdAt: -1, _id: -1 },
      { name: "household_post_history" },
    ),
    database.collection("comments").createIndex(
      { postId: 1, createdAt: 1, _id: 1 },
      { name: "post_comment_history" },
    ),
    database.collection("chore_images").createIndex(
      { householdId: 1, choreId: 1 },
      { name: "household_chore_images" },
    ),
    database.collection("chore_completion_history").createIndex(
      { completionId: 1 },
      { name: "unique_chore_completion", unique: true },
    ),
    database.collection("chore_completion_history").createIndex(
      { householdId: 1, userId: 1, reviewedAt: -1, _id: -1 },
      { name: "member_chore_completion_history" },
    ),
  ];

  return Promise.all(indexTasks);
}

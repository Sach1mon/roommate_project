const notificationPreferences = {
  chore_deadline: "choreDeadlines",
  rating_changed: "ratingChanges",
  rating_request_approved: "ratingRequestDecisions",
  rating_request_declined: "ratingRequestDecisions",
  chore_completion_approved: "choreCompletionReviews",
  chore_completion_declined: "choreCompletionReviews",
  chore_reassignment_reminder: "choreReassignmentReminders",
  rating_request_pending: "pendingRatingRequests",
  chore_completion_pending: "pendingChoreCompletions",
  new_post: "newPosts",
  new_comment: "newComments",
};

export const defaultNotificationSettings = {
  choreDeadlines: true,
  ratingChanges: true,
  ratingRequestDecisions: true,
  choreCompletionReviews: true,
  choreReassignmentReminders: true,
  pendingRatingRequests: true,
  pendingChoreCompletions: true,
  newPosts: true,
  newComments: true,
};

export const notificationSettingGroups = {
  user: [
    {
      key: "choreDeadlines",
      label: "Chore deadline reminders",
      description: "When an assigned chore is approaching its deadline.",
    },
    {
      key: "ratingChanges",
      label: "Rating changes",
      description: "When your roommate rating changes.",
    },
    {
      key: "ratingRequestDecisions",
      label: "Rating request decisions",
      description: "When an administrator approves or declines your rating request.",
    },
    {
      key: "choreCompletionReviews",
      label: "Chore completion reviews",
      description: "When an administrator reviews one of your completed chores.",
    },
  ],
  admin: [
    {
      key: "choreReassignmentReminders",
      label: "Chore reassignment reminders",
      description: "When the next chore schedule needs to be assigned.",
    },
    {
      key: "pendingRatingRequests",
      label: "Pending rating requests",
      description: "When a roommate rating request is waiting for review.",
    },
    {
      key: "pendingChoreCompletions",
      label: "Pending chore completions",
      description: "When a completed chore is waiting for review.",
    },
  ],
  household: [
    {
      key: "newPosts",
      label: "New notice-board posts",
      description: "When someone in your household creates a post.",
    },
    {
      key: "newComments",
      label: "Comments on your posts",
      description: "When someone comments on a notice-board post you created.",
    },
  ],
};

export function getNotificationSettings(settings) {
  return {
    ...defaultNotificationSettings,
    ...settings,
  };
}

export function isNotificationEnabled(notificationType, settings) {
  if (notificationType === "mention") {
    return true;
  }

  const settingName = notificationPreferences[notificationType];

  if (!settingName) {
    return true;
  }

  return getNotificationSettings(settings)[settingName] !== false;
}

export function getVisibleNotificationSettings(role) {
  const roleSettings = role === "admin" ? notificationSettingGroups.admin : notificationSettingGroups.user;

  return [...roleSettings, ...notificationSettingGroups.household];
}

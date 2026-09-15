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

const defaultNotificationSettings = {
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

const userSettings = [
  {
    key: "choreDeadlines",
    labelKey: "notificationSettings.choreDeadlines.label",
    descriptionKey: "notificationSettings.choreDeadlines.description",
  },
  {
    key: "ratingChanges",
    labelKey: "notificationSettings.ratingChanges.label",
    descriptionKey: "notificationSettings.ratingChanges.description",
  },
  {
    key: "ratingRequestDecisions",
    labelKey: "notificationSettings.ratingRequestDecisions.label",
    descriptionKey: "notificationSettings.ratingRequestDecisions.description",
  },
  {
    key: "choreCompletionReviews",
    labelKey: "notificationSettings.choreCompletionReviews.label",
    descriptionKey: "notificationSettings.choreCompletionReviews.description",
  },
];

const administratorSettings = [
  {
    key: "choreReassignmentReminders",
    labelKey: "notificationSettings.choreReassignmentReminders.label",
    descriptionKey: "notificationSettings.choreReassignmentReminders.description",
  },
  {
    key: "pendingRatingRequests",
    labelKey: "notificationSettings.pendingRatingRequests.label",
    descriptionKey: "notificationSettings.pendingRatingRequests.description",
  },
  {
    key: "pendingChoreCompletions",
    labelKey: "notificationSettings.pendingChoreCompletions.label",
    descriptionKey: "notificationSettings.pendingChoreCompletions.description",
  },
];

const householdSettings = [
  {
    key: "newPosts",
    labelKey: "notificationSettings.newPosts.label",
    descriptionKey: "notificationSettings.newPosts.description",
  },
  {
    key: "newComments",
    labelKey: "notificationSettings.newComments.label",
    descriptionKey: "notificationSettings.newComments.description",
  },
];

export function getNotificationSettings(settings) {
  return {
    ...defaultNotificationSettings,
    ...settings,
  };
}

export function getDisabledNotificationTypes(settings) {
  const resolvedSettings = getNotificationSettings(settings);

  return Object.entries(notificationPreferences)
    .filter(([, settingName]) => resolvedSettings[settingName] === false)
    .map(([notificationType]) => notificationType);
}

export function getVisibleNotificationSettingGroups(user) {
  const participatesAsMember = user.participatesAsMember !== false;

  return {
    user: participatesAsMember ? userSettings : [],
    administrator: user.role === "admin" ? administratorSettings : [],
    household: householdSettings,
  };
}

const CHORE_DEADLINE_REMINDER_WINDOW_MILLISECONDS =
  7 * 24 * 60 * 60 * 1000;

export function getChoreDeadlineReminderWindowEnd(date) {
  return new Date(date.getTime() + CHORE_DEADLINE_REMINDER_WINDOW_MILLISECONDS);
}

export function getChorePeriodStart(choreType, date) {
  const periodStart = new Date(date);

  periodStart.setUTCHours(0, 0, 0, 0);

  if (choreType === "weekly") {
    const daysSinceMonday = (periodStart.getUTCDay() + 6) % 7;
    periodStart.setUTCDate(periodStart.getUTCDate() - daysSinceMonday);
  } else {
    periodStart.setUTCDate(1);
  }

  return periodStart;
}

export function getChoreDeadlineReminderKey(choreId, deadline) {
  return `chore-deadline:${choreId}:${deadline.toISOString()}`;
}

export function getChoreReassignmentReminderKey(
  householdId,
  choreType,
  periodStart,
) {
  return `chore-reassignment:${householdId}:${choreType}:${periodStart.toISOString()}`;
}

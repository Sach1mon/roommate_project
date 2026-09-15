const CHORE_DEADLINE_REMINDER_WINDOW_MILLISECONDS =
  7 * 24 * 60 * 60 * 1000;

export function advanceChoreDeadline(currentDeadline, choreType, now) {
  const deadline =
    currentDeadline instanceof Date && !Number.isNaN(currentDeadline.getTime())
      ? new Date(currentDeadline)
      : new Date(now);

  // Teacher: do...while은 최소 한 번 다음 기한으로 넘기고, 과거 기한이면 미래가 될 때까지 반복합니다. 1월 31일의 월간 할 일과 여러 주 밀린 주간 할 일을 기존 테스트 입력으로 따라가 보기.
  do {
    if (choreType === "weekly") {
      deadline.setUTCDate(deadline.getUTCDate() + 7);
    } else {
      const dayOfMonth = deadline.getUTCDate();

      deadline.setUTCDate(1);
      deadline.setUTCMonth(deadline.getUTCMonth() + 1);

      const lastDayOfNewMonth = new Date(
        Date.UTC(deadline.getUTCFullYear(), deadline.getUTCMonth() + 1, 0),
      ).getUTCDate();

      deadline.setUTCDate(Math.min(dayOfMonth, lastDayOfNewMonth));
    }
  } while (deadline <= now);

  return deadline;
}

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

export function getOverdueChoreRatingEventId(choreId, deadline) {
  return `overdue-chore-rating:${choreId}:${deadline.toISOString()}`;
}

export function isOverdueUnfinishedChore(chore, now) {
  return (
    chore?.status === "pending" &&
    chore.deadline instanceof Date &&
    !Number.isNaN(chore.deadline.getTime()) &&
    chore.deadline < now
  );
}

export function getChoreReassignmentReminderKey(
  householdId,
  choreType,
  periodStart,
) {
  return `chore-reassignment:${householdId}:${choreType}:${periodStart.toISOString()}`;
}

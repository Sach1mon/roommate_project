const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

const choreStatusLabels = {
  completed: "Completed",
  pending: "Pending",
  pending_review: "Pending review",
};

export function formatDate(date) {
  return dateFormatter.format(date);
}

export function getChoreStatusLabel(status) {
  return choreStatusLabels[status] || status;
}

export function getMemberName(members, userId, fallback = "Unknown member") {
  const member = members.find(
    (householdMember) => householdMember._id.toHexString() === userId,
  );

  return member ? member.name : fallback;
}

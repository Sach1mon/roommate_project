const mentionPattern = /(^|[^\w@])@([a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?)/gi;
const usernamePattern = /^[a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?$/;

export function normalizeUsername(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isValidUsername(value) {
  return usernamePattern.test(normalizeUsername(value));
}

export function getMentionHandle(user) {
  const username = normalizeUsername(user?.username);

  if (isValidUsername(username)) {
    return username;
  }

  if (typeof user?.email !== "string") {
    return "";
  }

  return user.email.split("@")[0].trim().toLowerCase();
}

export function extractMentionHandles(text) {
  if (typeof text !== "string") {
    return [];
  }

  const handles = new Set();

  for (const match of text.matchAll(mentionPattern)) {
    handles.add(match[2].toLowerCase());
  }

  return [...handles];
}

export function getMentionedUsers(text, users, excludedUserId = "") {
  const mentionedHandles = new Set(extractMentionHandles(text));

  return users.filter((user) => {
    const userId = user?._id?.toHexString?.() || "";

    return (
      userId !== excludedUserId &&
      mentionedHandles.has(getMentionHandle(user))
    );
  });
}

const mentionPattern = /(^|[^\w@])@([a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?)/gi;

export function getMentionHandle(user) {
  const username =
    typeof user?.username === "string" ? user.username.trim().toLowerCase() : "";

  if (username) {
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

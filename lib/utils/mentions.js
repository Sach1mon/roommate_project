const mentionPattern = /(^|[^\w@])@([a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?)/gi;
const usernamePattern = /^[a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?$/;
const activeMentionPattern = /(^|[^\w@])@([a-z0-9._+-]*)$/i;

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

export function findActiveMention(text, cursorPosition) {
  if (
    typeof text !== "string" ||
    !Number.isInteger(cursorPosition) ||
    cursorPosition < 0 ||
    cursorPosition > text.length
  ) {
    return null;
  }

  const match = text.slice(0, cursorPosition).match(activeMentionPattern);

  if (!match) {
    return null;
  }

  const query = match[2].toLowerCase();

  return {
    end: cursorPosition,
    query,
    start: cursorPosition - query.length - 1,
  };
}

export function replaceActiveMention(text, activeMention, username) {
  const handle = normalizeUsername(username);
  const start = activeMention?.start;
  const end = activeMention?.end;

  if (
    typeof text !== "string" ||
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end < start ||
    end > text.length ||
    !isValidUsername(handle)
  ) {
    return null;
  }

  const textAfterMention = text.slice(end);
  const hasSeparator = /^\s/.test(textAfterMention);
  const insertedMention = `@${handle}${hasSeparator ? "" : " "}`;

  return {
    cursorPosition:
      start + insertedMention.length + (hasSeparator ? 1 : 0),
    text:
      text.slice(0, start) + insertedMention + textAfterMention,
  };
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

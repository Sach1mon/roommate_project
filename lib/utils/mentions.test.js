import assert from "node:assert/strict";
import test from "node:test";

import {
  extractMentionHandles,
  findActiveMention,
  getMentionedUsers,
  getMentionHandle,
  isValidUsername,
  normalizeUsername,
  replaceActiveMention,
} from "./mentions.js";

function userId(value) {
  return {
    toHexString() {
      return value;
    },
  };
}

test("extracts unique case-insensitive mention handles", () => {
  assert.deepEqual(
    extractMentionHandles("Thanks @Alex, @priya-shah and again @ALEX."),
    ["alex", "priya-shah"],
  );
});

test("uses the email prefix when a user has no stored username", () => {
  assert.equal(
    getMentionHandle({ email: "Taylor.Smith+home@example.com" }),
    "taylor.smith+home",
  );
});

test("normalizes and validates usernames used for mentions", () => {
  assert.equal(normalizeUsername("  Alex.Smith  "), "alex.smith");
  assert.equal(isValidUsername("alex.smith"), true);
  assert.equal(isValidUsername("-alex"), false);
  assert.equal(isValidUsername("alex@home"), false);
});

test("finds mentioned users and excludes the author", () => {
  const users = [
    { _id: userId("1"), username: "alex" },
    { _id: userId("2"), username: "priya" },
    { _id: userId("3"), email: "casey@example.com" },
  ];

  const mentionedUsers = getMentionedUsers(
    "@alex, please coordinate with @CASEY.",
    users,
    "1",
  );

  assert.deepEqual(
    mentionedUsers.map((user) => user._id.toHexString()),
    ["3"],
  );
});

test("finds the mention being typed at the cursor", () => {
  assert.deepEqual(findActiveMention("Thanks @Al", 10), {
    end: 10,
    query: "al",
    start: 7,
  });
  assert.deepEqual(findActiveMention("Hello @", 7), {
    end: 7,
    query: "",
    start: 6,
  });
});

test("does not treat an email address as an active mention", () => {
  assert.equal(findActiveMention("alex@example", 12), null);
});

test("replaces only the active mention and preserves surrounding text", () => {
  const text = "Ask @mi about dinner";
  const activeMention = findActiveMention(text, 7);

  assert.deepEqual(replaceActiveMention(text, activeMention, "Minseo"), {
    cursorPosition: 12,
    text: "Ask @minseo about dinner",
  });
});

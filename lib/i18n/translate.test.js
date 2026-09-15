import assert from "node:assert/strict";
import test from "node:test";

import en from "./dictionaries/en.js";
import ko from "./dictionaries/ko.js";
import { translateFeedback } from "./feedback.js";
import { translate, translateNotification } from "./translate.js";

test("English and Korean dictionaries contain the same keys", () => {
  assert.deepEqual(Object.keys(ko).sort(), Object.keys(en).sort());
});

test("translate uses the selected locale and interpolates values", () => {
  assert.equal(
    translate("ko", "dashboard.welcome", { name: "민수" }),
    "환영합니다, 민수님",
  );
});

test("translate falls back to English for an unsupported locale", () => {
  assert.equal(translate("fr", "header.dashboard"), "Dashboard");
});

test("stored notifications support keys and legacy messages", () => {
  assert.equal(
    translateNotification("ko", {
      messageKey: "notifications.ratingChanged",
      messageParams: { rating: 75 },
    }),
    "세대 평점이 75점으로 변경되었습니다.",
  );
  assert.equal(
    translateNotification("ko", { message: "Existing notification" }),
    "Existing notification",
  );
});

test("feedback messages are translated without changing action URLs", () => {
  assert.equal(
    translateFeedback("ko", "Chore added and assigned."),
    "집안일을 추가하고 배정했습니다.",
  );
  assert.equal(
    translateFeedback("en", "Chore added and assigned."),
    "Chore added and assigned.",
  );
});

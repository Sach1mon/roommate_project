import assert from "node:assert/strict";
import test from "node:test";

import { getCanonicalObjectIdString } from "./object-id.js";

test("keeps a canonical ObjectId string unchanged", () => {
  const objectId = "abcdefabcdefabcdefabcdef";

  assert.equal(getCanonicalObjectIdString(objectId), objectId);
});

test("normalizes uppercase ObjectId strings", () => {
  assert.equal(
    getCanonicalObjectIdString("ABCDEFABCDEFABCDEFABCDEF"),
    "abcdefabcdefabcdefabcdef",
  );
});

test("rejects values that are not ObjectId strings", () => {
  assert.equal(getCanonicalObjectIdString("not-an-object-id"), "");
  assert.equal(getCanonicalObjectIdString(null), "");
});

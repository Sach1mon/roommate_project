import assert from "node:assert/strict";
import test from "node:test";

import { calculateUpdatedRating } from "./rating.js";

test("calculates a rating with the project formula", () => {
  assert.equal(calculateUpdatedRating(50, 8), 65);
  assert.equal(calculateUpdatedRating(81, 1), 45.5);
  assert.equal(calculateUpdatedRating(100, 10), 100);
});

test("uses the starting rating when the stored rating is invalid", () => {
  assert.equal(calculateUpdatedRating(undefined, 10), 75);
  assert.equal(calculateUpdatedRating(120, 5), 50);
});

test("rejects points outside the one-to-ten range", () => {
  assert.throws(() => calculateUpdatedRating(50, 0), RangeError);
  assert.throws(() => calculateUpdatedRating(50, 11), RangeError);
  assert.throws(() => calculateUpdatedRating(50, 7.5), RangeError);
});

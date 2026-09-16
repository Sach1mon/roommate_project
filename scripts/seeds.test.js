import assert from "node:assert/strict";
import test from "node:test";

import { createSeedData } from "./seeds.js";

const seedDataPromise = createSeedData();

test("seed data keeps household data out of Better Auth users", async () => {
  const seedData = await seedDataPromise;
  const householdOnlyFields = [
    "appliedRatingEvents",
    "householdId",
    "participatesAsMember",
    "rating",
    "role",
  ];

  for (const user of seedData.user) {
    for (const fieldName of householdOnlyFields) {
      assert.equal(Object.hasOwn(user, fieldName), false);
    }
  }
});

test("every seeded host has a house-user relationship", async () => {
  const seedData = await seedDataPromise;
  const relationships = new Set(
    seedData.house_users.map(
      (houseUser) => `${houseUser.householdId}:${houseUser.userId}`,
    ),
  );

  for (const household of seedData.households) {
    assert.ok(
      relationships.has(`${household._id.toHexString()}:${household.userId}`),
    );
  }
});

test("seed data includes a host who can select multiple households", async () => {
  const seedData = await seedDataPromise;
  const hostedHouseholdCounts = new Map();

  for (const household of seedData.households) {
    const count = hostedHouseholdCounts.get(household.userId) || 0;

    hostedHouseholdCounts.set(household.userId, count + 1);
  }

  const multipleHouseholdHost = [...hostedHouseholdCounts].find(
    ([, count]) => count > 1,
  );

  assert.ok(multipleHouseholdHost);

  const [hostUserId] = multipleHouseholdHost;
  const relatedHouseholdCount = seedData.house_users.filter(
    (houseUser) => houseUser.userId === hostUserId,
  ).length;

  assert.ok(relatedHouseholdCount > 1);
});

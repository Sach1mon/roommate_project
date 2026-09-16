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

test("seed data includes a host who is a member in another household", async () => {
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
  const hostedHouseholdIds = new Set(
    seedData.households
      .filter((household) => household.userId === hostUserId)
      .map((household) => household._id.toHexString()),
  );
  const relatedHouseholdCount = seedData.house_users.filter(
    (houseUser) => houseUser.userId === hostUserId,
  ).length;
  const guestRelationship = seedData.house_users.find(
    (houseUser) =>
      houseUser.userId === hostUserId &&
      !hostedHouseholdIds.has(houseUser.householdId),
  );

  assert.ok(relatedHouseholdCount > 1);
  assert.ok(guestRelationship);
});

test("seeded household notifications reference a valid member and household", async () => {
  const seedData = await seedDataPromise;
  const householdIds = new Set(
    seedData.households.map((household) => household._id.toHexString()),
  );
  const relationships = new Set(
    seedData.house_users.map(
      (houseUser) => `${houseUser.householdId}:${houseUser.userId}`,
    ),
  );

  for (const notification of seedData.notifications) {
    assert.ok(householdIds.has(notification.householdId));
    assert.ok(
      relationships.has(`${notification.householdId}:${notification.userId}`),
    );
  }
});

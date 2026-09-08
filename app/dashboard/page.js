import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { signOutAction } from "@/app/actions/auth.js";
import { getSession } from "@/lib/auth.js";
import { db } from "@/lib/db.js";

import HouseholdSetup from "./household-setup.js";

export const metadata = {
  title: "Dashboard | Roommate",
};

export default async function DashboardPage() {
  await connection();

  const session = await getSession();

  if (!session) {
    redirect("/");
  }

  if (!ObjectId.isValid(session.user.id)) {
    redirect("/");
  }

  const user = await db.collection("user").findOne({
    _id: new ObjectId(session.user.id),
  });

  if (!user) {
    redirect("/");
  }

  const hasValidHouseholdId =
    user.householdId && ObjectId.isValid(user.householdId);
  const household = hasValidHouseholdId
    ? await db.collection("households").findOne({
        _id: new ObjectId(user.householdId),
      })
    : null;
  const memberCount = household
    ? await db.collection("user").countDocuments({
        householdId: user.householdId,
      })
    : 0;

  return (
    <>
      <header>
        <nav aria-label="Primary navigation">
          <strong>Roommate</strong>
          <a aria-current="page" href="/dashboard">
            Dashboard
          </a>
        </nav>

        <form action={signOutAction}>
          <button type="submit">Log out</button>
        </form>
      </header>

      <main>
        <h1>Welcome, {session.user.name}</h1>
        <p>You are signed in as {session.user.email}.</p>

        {!user.householdId ? <HouseholdSetup /> : null}

        {user.householdId && !household ? (
          <section>
            <h2>Your household</h2>
            <p>The connected household could not be found.</p>
          </section>
        ) : null}

        {household ? (
          <section>
            <h2>{household.name}</h2>
            <dl>
              <dt>Household ID</dt>
              <dd>{household._id.toHexString()}</dd>

              <dt>Your role</dt>
              <dd>{user.role === "admin" ? "Admin" : "Member"}</dd>

              <dt>Members</dt>
              <dd>{memberCount}</dd>
            </dl>

            <h3>House rules</h3>
            <p>{household.rules || "No house rules have been added yet."}</p>
          </section>
        ) : null}
      </main>
    </>
  );
}

import { redirect } from "next/navigation";
import { connection } from "next/server";

import { signOutAction } from "@/app/actions/auth.js";
import { getSession } from "@/lib/auth.js";

export const metadata = {
  title: "Dashboard | Roommate",
};

export default async function DashboardPage() {
  await connection();

  const session = await getSession();

  if (!session) {
    redirect("/");
  }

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

        <section>
          <h2>Your household</h2>
          <p>
            Household creation and invitations will be added in the next
            project slice.
          </p>
        </section>
      </main>
    </>
  );
}

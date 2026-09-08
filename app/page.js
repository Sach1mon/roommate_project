import { redirect } from "next/navigation";
import { connection } from "next/server";

import { getSession } from "@/lib/auth.js";

import AuthForm from "./auth-form.js";

export default async function HomePage() {
  await connection();

  const session = await getSession();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <main>
      <header>
        <h1>Roommate</h1>
        <p>Share a home and stay on the same page.</p>
      </header>

      <p>
        Keep household tasks, shared expenses, and important notices in one
        place.
      </p>

      <AuthForm />
    </main>
  );
}

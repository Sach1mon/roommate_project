import { redirect } from "next/navigation";
import { connection } from "next/server";

import { getSession } from "@/lib/auth.js";
import { getLocale } from "@/lib/i18n/get-locale.js";
import { translate } from "@/lib/i18n/translate.js";
import LocaleSwitcher from "@/components/locale-switcher.js";

import AuthForm from "./auth-form.js";
import styles from "./page.module.css";

export default async function HomePage() {
  await connection();

  const session = await getSession();

  if (session) {
    redirect("/dashboard");
  }

  const locale = await getLocale();

  return (
    <main className={styles.authPage} data-auth-page>
      <header>
        <h1>{translate(locale, "common.roommate")}</h1>
        <p>{translate(locale, "home.tagline")}</p>
      </header>

      <LocaleSwitcher locale={locale} />

      <p>{translate(locale, "home.introduction")}</p>

      <AuthForm locale={locale} />
    </main>
  );
}

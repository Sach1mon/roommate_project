"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";

import {
  isSupportedLocale,
  localeCookieName,
} from "@/lib/i18n/config.js";

export async function setLocaleAction(formData) {
  const locale = formData.get("locale");

  if (!isSupportedLocale(locale)) {
    return;
  }

  const cookieStore = await cookies();

  cookieStore.set(localeCookieName, locale, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  refresh();
}

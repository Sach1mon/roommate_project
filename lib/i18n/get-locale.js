import "server-only";

import { cookies } from "next/headers";

import {
  defaultLocale,
  isSupportedLocale,
  localeCookieName,
} from "./config.js";

export async function getLocale() {
  const cookieStore = await cookies();
  const locale = cookieStore.get(localeCookieName)?.value;

  return isSupportedLocale(locale) ? locale : defaultLocale;
}

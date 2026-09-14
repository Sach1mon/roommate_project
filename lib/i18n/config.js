export const defaultLocale = "en";
export const localeCookieName = "roommate-locale";
export const supportedLocales = ["en", "ko"];

export function isSupportedLocale(locale) {
  return supportedLocales.includes(locale);
}

import { defaultLocale, isSupportedLocale } from "./config.js";
import en from "./dictionaries/en.js";
import ko from "./dictionaries/ko.js";

const dictionaries = { en, ko };

export function translate(locale, key, values = {}) {
  const resolvedLocale = isSupportedLocale(locale) ? locale : defaultLocale;
  const template =
    dictionaries[resolvedLocale][key] ?? dictionaries[defaultLocale][key] ?? key;

  return template.replace(/\{(\w+)\}/g, (match, valueName) =>
    Object.hasOwn(values, valueName) ? String(values[valueName]) : match,
  );
}

export function translateNotification(locale, notification) {
  if (!notification.messageKey) {
    return notification.message || "";
  }

  const messageParams = { ...notification.messageParams };

  if (messageParams.deadline) {
    const deadline = new Date(messageParams.deadline);

    if (!Number.isNaN(deadline.getTime())) {
      messageParams.date = new Intl.DateTimeFormat(
        locale === "ko" ? "ko-KR" : "en-US",
        { dateStyle: "medium", timeZone: "UTC" },
      ).format(deadline);
    }
  }

  return translate(locale, notification.messageKey, messageParams);
}

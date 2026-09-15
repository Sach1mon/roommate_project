import { defaultLocale } from "../i18n/config.js";
import { translate } from "../i18n/translate.js";

export function formatDate(date, locale = defaultLocale) {
  return new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

export function getChoreStatusLabel(status, locale = defaultLocale) {
  const key = `status.${status}`;
  const label = translate(locale, key);

  return label === key ? status : label;
}

export function getMemberName(members, userId, fallback = "Unknown member") {
  const member = members.find(
    (householdMember) => householdMember._id.toHexString() === userId,
  );

  return member ? member.name : fallback;
}

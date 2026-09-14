import Link from "next/link";

import { signOutAction } from "@/app/actions/auth.js";
import { markNotificationReadAction } from "@/app/actions/notifications.js";
import { translate, translateNotification } from "@/lib/i18n/translate.js";
import LocaleSwitcher from "@/components/locale-switcher.js";

const navigationLinks = [
  { href: "/dashboard", labelKey: "header.dashboard", page: "dashboard" },
  { href: "/my-page", labelKey: "header.myPage", page: "my-page" },
  {
    href: "/notice-board",
    labelKey: "header.noticeBoard",
    page: "notice-board",
  },
];

function notificationTime(createdAt, locale) {
  return new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(createdAt));
}

export default function Header({
  currentPage,
  notifications = [],
  unreadCount = 0,
  userName,
  locale,
}) {
  return (
    <header>
      <nav aria-label={translate(locale, "header.primaryNavigation")}>
        <strong>{translate(locale, "common.roommate")}</strong>

        {navigationLinks.map((link) => (
          <Link
            aria-current={currentPage === link.page ? "page" : undefined}
            href={link.href}
            key={link.href}
          >
            {translate(locale, link.labelKey)}
          </Link>
        ))}
      </nav>

      <nav aria-label={translate(locale, "header.accountNavigation")}>
        <LocaleSwitcher locale={locale} />
        <details>
          <summary>
            {translate(locale, "header.notifications")}
            {unreadCount ? ` (${unreadCount})` : ""}
          </summary>

          <section aria-label={translate(locale, "header.notifications")}>
            <h2>{translate(locale, "header.notifications")}</h2>
            {notifications.length ? (
              <ul>
                {notifications.map((notification) => (
                  <li key={notification.id}>
                    <p>{translateNotification(locale, notification)}</p>
                    <small>{notificationTime(notification.createdAt, locale)}</small>
                    {!notification.read ? (
                      <form action={markNotificationReadAction}>
                        <input
                          name="notificationId"
                          type="hidden"
                          value={notification.id}
                        />
                        <button type="submit">
                          {translate(locale, "header.markAsRead")}
                        </button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p>{translate(locale, "header.noNotifications")}</p>
            )}
          </section>
        </details>

        <details>
          <summary>{userName}</summary>
          <p>
            <Link href="/settings">{translate(locale, "header.settings")}</Link>
          </p>
          <form action={signOutAction}>
            <button type="submit">{translate(locale, "header.logOut")}</button>
          </form>
        </details>
      </nav>
    </header>
  );
}

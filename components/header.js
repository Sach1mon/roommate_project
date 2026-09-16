import Link from "next/link";

import { signOutAction } from "@/app/actions/auth.js";
import { markNotificationReadAction } from "@/app/actions/notifications.js";
import { translate, translateNotification } from "@/lib/i18n/translate.js";
import LocaleSwitcher from "@/components/locale-switcher.js";

import AutoClosingDetails from "./auto-closing-details.js";
import styles from "./header.module.css";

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
  householdId,
  notifications = [],
  unreadCount = 0,
  userName,
  locale,
}) {
  return (
    <header className={styles.siteHeader}>
      <nav
        aria-label={translate(locale, "header.primaryNavigation")}
        className={styles.primaryNav}
      >
        <strong className={styles.brand}>{translate(locale, "common.roommate")}</strong>

        {navigationLinks.map((link) => {
          const href = householdId
            ? `${link.href}?householdId=${householdId}`
            : link.href;

          return (
            <Link
              aria-current={currentPage === link.page ? "page" : undefined}
              href={href}
              key={link.href}
            >
              {translate(locale, link.labelKey)}
            </Link>
          );
        })}
      </nav>

      <nav
        aria-label={translate(locale, "header.accountNavigation")}
        className={styles.accountNav}
      >
        <LocaleSwitcher locale={locale} />
        <AutoClosingDetails className={styles.notificationMenu}>
          <summary
            aria-label={`${translate(locale, "header.notifications")}${
              unreadCount ? ` (${unreadCount})` : ""
            }`}
          >
            {unreadCount ? (
              <span aria-hidden="true" className={styles.notificationCount}>
                {unreadCount}
              </span>
            ) : null}
          </summary>

          {/* // Teacher: details·summary는 브라우저가 여닫기를 처리하므로 이 메뉴에는 useState가 없습니다. 읽음 처리는 Server Action 폼으로 이어집니다. 어떤 상호작용부터 Client Component가 필요한지 구분해 보기. */}
          <section
            aria-label={translate(locale, "header.notifications")}
            className={styles.notificationPanel}
          >
            <h2>{translate(locale, "header.notifications")}</h2>
            {notifications.length ? (
              <ul>
                {notifications.map((notification) => (
                  <li key={notification.id}>
                    <p>
                      {notification.householdName ? (
                        <>
                          <strong>{notification.householdName}</strong>
                          {": "}
                        </>
                      ) : null}
                      {translateNotification(locale, notification)}
                    </p>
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
        </AutoClosingDetails>

        <AutoClosingDetails className={styles.profileMenu}>
          <summary>{userName}</summary>
          <div className={styles.profilePanel}>
            <p>
              <Link
                href={
                  householdId
                    ? `/settings?householdId=${householdId}`
                    : "/settings"
                }
              >
                {translate(locale, "header.settings")}
              </Link>
            </p>
            <form action={signOutAction}>
              <button type="submit">{translate(locale, "header.logOut")}</button>
            </form>
          </div>
        </AutoClosingDetails>
      </nav>
    </header>
  );
}

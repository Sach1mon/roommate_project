import Link from "next/link";

import { signOutAction } from "@/app/actions/auth.js";
import { markNotificationReadAction } from "@/app/actions/notifications.js";

const navigationLinks = [
  { href: "/dashboard", label: "Dashboard", page: "dashboard" },
  { href: "/my-page", label: "My Page", page: "my-page" },
  {
    href: "/notice-board",
    label: "Notice Board",
    page: "notice-board",
  },
];

function notificationTime(createdAt) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(createdAt));
}

export default function Header({
  currentPage,
  notifications = [],
  unreadCount = 0,
  userName,
}) {
  return (
    <header>
      <nav aria-label="Primary navigation">
        <strong>Roommate</strong>

        {navigationLinks.map((link) => (
          <Link
            aria-current={currentPage === link.page ? "page" : undefined}
            href={link.href}
            key={link.href}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <nav aria-label="Account navigation">
        <details>
          <summary>
            Notifications{unreadCount ? ` (${unreadCount})` : ""}
          </summary>

          {/* // Teacher: details·summary는 브라우저가 여닫기를 처리하므로 이 메뉴에는 useState가 없습니다. 읽음 처리는 Server Action 폼으로 이어집니다. 어떤 상호작용부터 Client Component가 필요한지 구분해 보기. */}
          <section aria-label="Notifications">
            <h2>Notifications</h2>
            {notifications.length ? (
              <ul>
                {notifications.map((notification) => (
                  <li key={notification.id}>
                    <p>{notification.message}</p>
                    <small>{notificationTime(notification.createdAt)}</small>
                    {!notification.read ? (
                      <form action={markNotificationReadAction}>
                        <input
                          name="notificationId"
                          type="hidden"
                          value={notification.id}
                        />
                        <button type="submit">Mark as read</button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p>You have no notifications.</p>
            )}
          </section>
        </details>

        <details>
          <summary>{userName}</summary>
          <p>
            <Link href="/settings">Settings</Link>
          </p>
          <form action={signOutAction}>
            <button type="submit">Log out</button>
          </form>
        </details>
      </nav>
    </header>
  );
}

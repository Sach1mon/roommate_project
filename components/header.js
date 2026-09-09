"use client";

import { useState } from "react";

import { signOutAction } from "@/app/actions/auth.js";
import { markNotificationReadAction } from "@/app/actions/notifications.js";

function notificationTime(createdAt) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(createdAt));
}

export default function Header({ activePage, notifications, unreadCount, userName }) {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  return (
    <header>
      <nav aria-label="Primary navigation">
        <strong>Roommate</strong>
        <a aria-current={activePage === "dashboard" ? "page" : undefined} href="/dashboard">
          Dashboard
        </a>
        <a aria-current={activePage === "my-page" ? "page" : undefined} href="/my-page">
          My Page
        </a>
        <a aria-current={activePage === "notice-board" ? "page" : undefined} href="/notice-board">
          Notice Board
        </a>
      </nav>

      <nav aria-label="Account navigation">
        <div>
          <button
            aria-expanded={isNotificationsOpen}
            aria-haspopup="dialog"
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            type="button"
          >
            Notifications{unreadCount ? ` (${unreadCount})` : ""}
          </button>

          {isNotificationsOpen ? (
            <section aria-label="Notifications" role="dialog">
              <h2>Notifications</h2>
              {notifications.length ? (
                <ul>
                  {notifications.map((notification) => (
                    <li key={notification.id}>
                      <p>{notification.message}</p>
                      <small>{notificationTime(notification.createdAt)}</small>
                      {!notification.read ? (
                        <form action={markNotificationReadAction}>
                          <input name="notificationId" type="hidden" value={notification.id} />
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
          ) : null}
        </div>

        <div>
          <button
            aria-expanded={isProfileMenuOpen}
            aria-haspopup="menu"
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            type="button"
          >
            {userName}
          </button>

          {isProfileMenuOpen ? (
            <div aria-label="Profile menu" role="menu">
              <a href="/settings" role="menuitem">
                Settings
              </a>
              <form action={signOutAction}>
                <button role="menuitem" type="submit">
                  Log out
                </button>
              </form>
            </div>
          ) : null}
        </div>
      </nav>
    </header>
  );
}

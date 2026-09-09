import Header from "@/components/header.js";
import { isNotificationEnabled } from "@/lib/notifications.js";
import { db } from "@/lib/db.js";

export default async function AppHeader({ activePage, user }) {
  const notifications = await db
    .collection("notifications")
    .find({ userId: user._id.toHexString() })
    .sort({ createdAt: -1 })
    .limit(20)
    .toArray();
  const visibleNotifications = notifications.filter((notification) =>
    isNotificationEnabled(notification.type, user.notificationSettings),
  );
  const unreadCount = visibleNotifications.filter(
    (notification) => !notification.read,
  ).length;

  return (
    <Header
      activePage={activePage}
      notifications={visibleNotifications.map((notification) => ({
        id: notification._id.toHexString(),
        message: notification.message,
        createdAt: notification.createdAt.toISOString(),
        read: notification.read,
      }))}
      unreadCount={unreadCount}
      userName={user.name}
    />
  );
}

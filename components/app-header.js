import Header from "@/components/header.js";
import { db } from "@/lib/db.js";
import { ensureScheduledNotifications } from "@/lib/notification-reminders.js";
import { getDisabledNotificationTypes } from "@/lib/utils/notification-settings.js";

export default async function AppHeader({ currentPage, user }) {
  await ensureScheduledNotifications(user);

  const disabledTypes = getDisabledNotificationTypes(
    user.notificationSettings,
  );
  const notificationFilter = {
    userId: user._id.toHexString(),
    ...(disabledTypes.length ? { type: { $nin: disabledTypes } } : {}),
  };
  const [notifications, unreadCount] = await Promise.all([
    db
      .collection("notifications")
      .find(notificationFilter)
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray(),
    db.collection("notifications").countDocuments({
      ...notificationFilter,
      read: false,
    }),
  ]);

  return (
    <Header
      currentPage={currentPage}
      notifications={notifications.map((notification) => ({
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

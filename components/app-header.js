import Header from "@/components/header.js";
import { db } from "@/lib/db.js";
import { getLocale } from "@/lib/i18n/get-locale.js";
import { getDisabledNotificationTypes } from "@/lib/utils/notification-settings.js";

export default async function AppHeader({ currentPage, user }) {
  const locale = await getLocale();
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
        messageKey: notification.messageKey,
        messageParams: notification.messageParams,
        createdAt: notification.createdAt.toISOString(),
        read: notification.read,
      }))}
      unreadCount={unreadCount}
      userName={user.name}
      locale={locale}
    />
  );
}

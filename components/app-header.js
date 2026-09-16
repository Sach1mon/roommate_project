import { ObjectId } from "mongodb";

import Header from "@/components/header.js";
import { db } from "@/lib/db.js";
import { getLocale } from "@/lib/i18n/get-locale.js";
import { getDisabledNotificationTypes } from "@/lib/utils/notification-settings.js";
import { getCanonicalObjectIdString } from "@/lib/utils/object-id.js";

export default async function AppHeader({ currentPage, householdId = "", user }) {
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
  const householdIds = [
    ...new Set(
      notifications
        .map((notification) =>
          getCanonicalObjectIdString(notification.householdId),
        )
        .filter(Boolean),
    ),
  ];
  const notificationHouseholds = householdIds.length
    ? await db
        .collection("households")
        .find(
          { _id: { $in: householdIds.map((id) => new ObjectId(id)) } },
          { projection: { name: 1 } },
        )
        .toArray()
    : [];
  const householdNames = new Map(
    notificationHouseholds.map((household) => [
      household._id.toHexString(),
      household.name,
    ]),
  );

  // Teacher: Header도 현재 Server Component인데 알림을 map으로 새 객체로 바꿔 전달합니다. AGENTS.md의 원본 DB 문서 전달·불필요한 계층 금지 기준으로, Header에서 _id와 날짜를 직접 표시하는 안을 비교해 보기.
  return (
    <Header
      currentPage={currentPage}
      householdId={householdId}
      notifications={notifications.map((notification) => ({
        id: notification._id.toHexString(),
        householdName:
          householdNames.get(
            getCanonicalObjectIdString(notification.householdId),
          ) || "",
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

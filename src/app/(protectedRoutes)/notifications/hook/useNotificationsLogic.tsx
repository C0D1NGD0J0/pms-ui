"use client";

import { useCallback, useState, useMemo } from "react";
import { useCurrentUser } from "@hooks/useCurrentUser";
import {
  useSSENotificationActions,
  useSSENotifications,
} from "@store/sseNotification.store";
import {
  buildNotificationActionUrl,
  groupNotificationsByDate,
  getNotificationCategory,
} from "@utils/notificationUtils";

const filterOptions = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "maintenance", label: "Maintenance" },
  { value: "payment", label: "Payments" },
  { value: "alert", label: "Alerts" },
  { value: "message", label: "Messages" },
];

export function useNotificationsLogic() {
  const { user } = useCurrentUser();
  const cuid = user?.client?.cuid;

  const { notifications, announcements } = useSSENotifications();
  const { markAsRead, markAllAsRead, reconnect } = useSSENotificationActions();
  const [activeFilter, setActiveFilter] = useState("all");

  const userContext = useMemo(
    () => ({ uid: user?.uid, roles: user?.roles as number[] | undefined }),
    [user]
  );

  const allNotifications = useMemo(() => {
    return [...notifications, ...announcements]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .map((n) => ({
        ...n,
        actionUrl:
          n.actionUrl ||
          buildNotificationActionUrl(n, userContext) ||
          undefined,
      }));
  }, [notifications, announcements, userContext]);

  const filteredNotifications = useMemo(() => {
    let filtered = [...allNotifications];

    switch (activeFilter) {
      case "unread":
        filtered = filtered.filter((n) => !n.isRead);
        break;
      case "maintenance":
        filtered = filtered.filter(
          (n) => getNotificationCategory(n) === "maintenance"
        );
        break;
      case "payment":
        filtered = filtered.filter(
          (n) => getNotificationCategory(n) === "payment"
        );
        break;
      case "alert":
        filtered = filtered.filter(
          (n) => getNotificationCategory(n) === "alert"
        );
        break;
      case "message":
        filtered = filtered.filter(
          (n) => getNotificationCategory(n) === "message"
        );
        break;
      default:
        break;
    }

    return filtered;
  }, [allNotifications, activeFilter]);

  const groupedNotifications = useMemo(() => {
    return groupNotificationsByDate(filteredNotifications);
  }, [filteredNotifications]);

  const unreadCount = allNotifications.filter((n) => !n.isRead).length;

  const handleMarkAsRead = useCallback(
    async (nuid: string, isTransient: boolean = false) => {
      if (cuid && !isTransient) {
        await markAsRead(cuid, nuid);
      }
    },
    [cuid, markAsRead]
  );

  const handleReconnect = useCallback(() => {
    if (cuid) {
      reconnect(cuid);
    }
  }, [cuid, reconnect]);

  const handleMarkAllAsRead = async () => {
    if (cuid) {
      await markAllAsRead(cuid);
    }
  };

  const handleDeleteNotification = (nuid: string) => {
    handleMarkAsRead(nuid);
  };

  return {
    activeFilter,
    filterOptions,
    unreadCount,
    groupedNotifications,
    setActiveFilter,
    handleMarkAsRead,
    handleReconnect,
    handleMarkAllAsRead,
    handleDeleteNotification,
  };
}

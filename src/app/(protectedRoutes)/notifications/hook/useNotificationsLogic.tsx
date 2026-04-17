"use client";

import { useCallback, useState, useMemo } from "react";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { groupNotificationsByDate } from "@utils/notificationUtils";
import {
  useSSENotificationActions,
  useSSENotifications,
} from "@store/sseNotification.store";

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
  const { markAsRead, reconnect } = useSSENotificationActions();
  const [activeFilter, setActiveFilter] = useState("all");

  const allNotifications = useMemo(() => {
    return [...notifications, ...announcements].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [notifications, announcements]);

  const filteredNotifications = useMemo(() => {
    let filtered = [...allNotifications];

    switch (activeFilter) {
      case "unread":
        filtered = filtered.filter((n) => !n.isRead);
        break;
      case "maintenance":
        filtered = filtered.filter(
          (n) => n.metadata?.category === "maintenance"
        );
        break;
      case "payment":
        filtered = filtered.filter((n) => n.metadata?.category === "payment");
        break;
      case "alert":
        filtered = filtered.filter((n) => n.metadata?.category === "alert");
        break;
      case "message":
        filtered = filtered.filter((n) => n.metadata?.category === "message");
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
    const unreadNotifications = allNotifications.filter(
      (n) => !n.isRead && !n.metadata?.isTransient
    );
    for (const notification of unreadNotifications) {
      await handleMarkAsRead(notification.nuid, false);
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

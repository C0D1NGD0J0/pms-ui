"use client";

import { subDays } from "date-fns";
import { useCallback, useState, useMemo } from "react";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { NOTIFICATION_FILTER_OPTIONS } from "@utils/constants";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  useSSENotificationActions,
  useSSENotifications,
} from "@store/sseNotification.store";
import {
  buildNotificationActionUrl,
  groupNotificationsByDate,
  getNotificationCategory,
} from "@utils/notificationUtils";

const PAGE_SIZE = 25;
const WINDOW_DAYS = 45;

export function useNotificationsLogic() {
  const { user } = useCurrentUser();
  const cuid = user?.client?.cuid;

  const { notifications, announcements } = useSSENotifications();
  const {
    markAsRead,
    markAllAsRead,
    archiveNotification,
    archiveAllRead,
    reconnect,
  } = useSSENotificationActions();
  const [activeFilter, setActiveFilter] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const { currentRole, isTenantPortalUser } = useUnifiedPermissions();
  // Without the role, tenants would be sent to staff-only lease/payment pages
  const userContext = useMemo(
    () => ({
      uid: user?.uid,
      roles: currentRole ? [currentRole] : [],
      isTenantPortalUser,
    }),
    [user?.uid, currentRole, isTenantPortalUser]
  );

  const cutoff = useMemo(() => subDays(new Date(), WINDOW_DAYS), []);

  const allNotifications = useMemo(() => {
    return [...notifications, ...announcements]
      .filter((n) => new Date(n.createdAt) >= cutoff)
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
  }, [notifications, announcements, userContext, cutoff]);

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

  const pagedNotifications = useMemo(
    () => filteredNotifications.slice(0, visibleCount),
    [filteredNotifications, visibleCount]
  );

  const hasMore = filteredNotifications.length > visibleCount;

  const loadMore = useCallback(() => {
    setVisibleCount((c) => c + PAGE_SIZE);
  }, []);

  // Reset page when filter changes
  const handleSetActiveFilter = useCallback((filter: string) => {
    setVisibleCount(PAGE_SIZE);
    setActiveFilter(filter);
  }, []);

  const groupedNotifications = useMemo(() => {
    return groupNotificationsByDate(pagedNotifications);
  }, [pagedNotifications]);

  const unreadCount = allNotifications.filter((n) => !n.isRead).length;
  const readCount = allNotifications.filter((n) => n.isRead).length;

  const handleMarkAsRead = useCallback(
    async (nuids: string[], isTransient: boolean = false) => {
      if (cuid && !isTransient) {
        for (const nuid of nuids) {
          await markAsRead(cuid, nuid);
        }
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

  const handleArchiveNotification = useCallback(
    async (nuids: string[]) => {
      if (cuid) {
        for (const nuid of nuids) {
          await archiveNotification(cuid, nuid);
        }
      }
    },
    [cuid, archiveNotification]
  );

  const handleArchiveAllRead = useCallback(async () => {
    if (cuid) {
      await archiveAllRead(cuid);
    }
  }, [cuid, archiveAllRead]);

  return {
    activeFilter,
    filterOptions: NOTIFICATION_FILTER_OPTIONS,
    unreadCount,
    readCount,
    groupedNotifications,
    hasMore,
    loadMore,
    setActiveFilter: handleSetActiveFilter,
    handleMarkAsRead,
    handleReconnect,
    handleMarkAllAsRead,
    handleArchiveNotification,
    handleArchiveAllRead,
  };
}

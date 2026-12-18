"use client";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import React, { useCallback, useMemo } from "react";
import { Button } from "@src/components/FormElements";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { INotification } from "@src/interfaces/notification.interface";
import {
  buildNotificationActionUrl,
  isSafeActionUrl,
} from "@utils/notificationUtils";

interface INotificationDropdownProps {
  notifications: INotification[];
  announcements: INotification[];
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  isConnected: boolean;
  isConnecting: boolean;
  hasError: boolean;
  reconnect: () => void;
}

const formatTime = (createdAt: string) =>
  formatDistanceToNow(new Date(createdAt), { addSuffix: true });

const getIconMeta = (type: string): { icon: string; variant: string } => {
  switch (type) {
    case "payment":
      return { icon: "bx-credit-card", variant: "warning" };
    case "property":
      return { icon: "bx-home", variant: "primary" };
    case "maintenance":
      return { icon: "bx-wrench", variant: "danger" };
    case "inspection":
      return { icon: "bx-search-alt", variant: "primary" };
    case "lease":
      return { icon: "bx-file", variant: "success" };
    case "system":
      return { icon: "bx-cog", variant: "muted" };
    case "user":
      return { icon: "bx-user", variant: "primary" };
    case "announcement":
      return { icon: "bx-megaphone", variant: "warning" };
    default:
      return { icon: "bx-bell", variant: "primary" };
  }
};

const getPriorityClass = (priority: string) => {
  switch (priority) {
    case "high":
      return "high-priority";
    case "medium":
      return "medium-priority";
    case "low":
      return "low-priority";
    default:
      return "";
  }
};

const NotificationDropdown = ({
  notifications,
  announcements,
  markAsRead,
  markAllAsRead,
  isConnected,
  isConnecting,
  hasError,
  reconnect,
}: INotificationDropdownProps) => {
  const router = useRouter();
  const { user } = useAuth();
  const { currentRole, isTenantPortalUser } = useUnifiedPermissions();

  // Lease notifications carry the luid in metadata rather than an actionUrl;
  // the role decides between the tenant portal and the staff lease page.
  const getActionUrl = useCallback(
    (notification: INotification): string | null => {
      if (isSafeActionUrl(notification.actionUrl))
        return notification.actionUrl;
      const builtUrl = buildNotificationActionUrl(notification, {
        uid: user?.uid,
        roles: currentRole ? [currentRole] : [],
        isTenantPortalUser,
      });
      return isSafeActionUrl(builtUrl ?? undefined) ? builtUrl : null;
    },
    [user?.uid, currentRole, isTenantPortalUser]
  );

  const allNotifications = useMemo(
    () =>
      [...notifications, ...announcements].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [notifications, announcements]
  );

  const unreadCount = useMemo(
    () => allNotifications.filter((n) => !n.isRead).length,
    [allNotifications]
  );

  const handleMarkAsRead = useCallback(
    (nuid: string, isTransient: boolean) => {
      if (!isTransient) markAsRead(nuid);
    },
    [markAsRead]
  );

  const handleNotificationClick = useCallback(
    (notification: INotification) => {
      const isTransient = notification.metadata?.isTransient === true;

      if (!notification.isRead) {
        handleMarkAsRead(notification.nuid, isTransient);
      }

      const actionUrl = getActionUrl(notification);
      if (!isTransient && actionUrl) {
        router.push(actionUrl);
      }
    },
    [handleMarkAsRead, router, getActionUrl]
  );

  const handleMarkAllAsRead = useCallback(
    () => markAllAsRead(),
    [markAllAsRead]
  );

  const handleViewAll = useCallback(
    () => router.push("/notifications"),
    [router]
  );

  return (
    <div className="navbar-notification-dropdown">
      <div className="navbar-notification-dropdown__header">
        <div className="notif-header-left">
          <h4>Notifications</h4>
          {unreadCount > 0 && (
            <span className="notif-unread-pill">{unreadCount}</span>
          )}
        </div>
        <div className="notif-header-right">
          {isConnecting && (
            <span className="connection-status connecting" title="Connecting…">
              <Icon name="bx-loader-alt" spin />
            </span>
          )}
          {isConnected && (
            <span className="connection-status connected" title="Live">
              <Icon name="bxs-circle" />
            </span>
          )}
          {hasError && (
            <span
              className="connection-status error"
              title="Click to retry"
              onClick={reconnect}
            >
              <Icon name="bx-wifi-off" />
            </span>
          )}
        </div>
      </div>

      {hasError && (
        <div className="navbar-notification-dropdown__error">
          <Icon name="bx-error-circle" />
          <span>Connection lost.</span>
          <Button label="Retry" onClick={reconnect} />
        </div>
      )}

      <div className="navbar-notification-dropdown__list">
        {allNotifications.slice(0, 5).map((notification) => {
          const isTransient = notification.metadata?.isTransient === true;
          const { icon, variant } = getIconMeta(notification.type);
          const actionUrl = isTransient ? null : getActionUrl(notification);

          return (
            <div
              key={notification.nuid}
              className={`navbar-notification-dropdown__item ${
                !notification.isRead ? "unread" : ""
              } ${getPriorityClass(notification.priority)} ${
                isTransient ? "transient" : ""
              } ${actionUrl ? "clickable" : ""}`}
              onClick={() => handleNotificationClick(notification)}
            >
              <div className={`notif-icon notif-icon--${variant}`}>
                <Icon name={icon} />
              </div>

              <div className="notif-body">
                <div className="notif-body__title-row">
                  <h5>{notification.title}</h5>
                  {notification.recipientType === "announcement" && (
                    <span className="notif-badge notif-badge--announcement">
                      Broadcast
                    </span>
                  )}
                  {!notification.isRead && (
                    <span className="notif-unread-dot" aria-label="Unread" />
                  )}
                </div>
                <p className="notif-body__message">{notification.message}</p>
                <div className="notif-body__meta">
                  <span className="notif-body__time">
                    {formatTime(notification.createdAt)}
                  </span>
                  {actionUrl && (
                    <Link
                      href={actionUrl}
                      className="notif-body__link"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View <Icon name="bx-chevron-right" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {allNotifications.length === 0 && (
          <div className="navbar-notification-dropdown__empty">
            <Icon name="bx-bell-off" />
            <p>No notifications</p>
          </div>
        )}
      </div>

      <div className="navbar-notification-dropdown__footer">
        {unreadCount >= 1 && (
          <Button
            label="Mark All Read"
            onClick={handleMarkAllAsRead}
            className="btn-outline btn-grow"
          />
        )}
        <Button
          label="View All"
          onClick={handleViewAll}
          className="btn-secondary btn-grow"
        />
      </div>
    </div>
  );
};

export default NotificationDropdown;

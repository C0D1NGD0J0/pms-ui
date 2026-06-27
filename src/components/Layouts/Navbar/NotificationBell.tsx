"use client";

import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import React, { useCallback, useEffect, useState, useRef } from "react";
import {
  useSSENotificationActions,
  useSSENotifications,
} from "@src/store/sseNotification.store";

import NotificationDropdown from "./NotificationDropdown";

export const NotificationBell: React.FC = () => {
  const { isLoggedIn } = useAuth();
  const cuid = useAuth().user?.client?.cuid;

  const { notifications, announcements, isConnected, isConnecting, hasError } =
    useSSENotifications();

  const { initializeConnection, markAsRead, markAllAsRead, reconnect } =
    useSSENotificationActions();

  const [isOpen, setIsOpen] = useState(false);
  const [hasNewNotification, setHasNewNotification] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const prevCountRef = useRef(0);

  useEffect(() => {
    if (cuid && isLoggedIn) {
      initializeConnection(cuid);
    }
  }, [cuid, isLoggedIn, initializeConnection]);

  const allNotifications = [...notifications, ...announcements];
  const unreadCount = allNotifications.filter((n) => !n.isRead).length;

  // Detect new notifications for shake animation
  useEffect(() => {
    if (
      allNotifications.length > prevCountRef.current &&
      prevCountRef.current > 0
    ) {
      setHasNewNotification(true);
      const timer = setTimeout(() => setHasNewNotification(false), 2000);
      return () => clearTimeout(timer);
    }
    prevCountRef.current = allNotifications.length;
  }, [allNotifications.length]);

  const handleMouseEnter = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsOpen(true), 200);
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsOpen(false), 300);
  }, []);

  const handleMarkAsRead = useCallback(
    (nuid: string) => {
      if (cuid) markAsRead(cuid, nuid);
    },
    [cuid, markAsRead],
  );

  const handleMarkAllAsRead = useCallback(() => {
    if (cuid) markAllAsRead(cuid);
  }, [cuid, markAllAsRead]);

  const handleReconnect = useCallback(() => {
    if (cuid) reconnect(cuid);
  }, [cuid, reconnect]);

  if (!isLoggedIn) return null;

  return (
    <li
      className={`navbar-menu__item navbar-notification-item ${
        unreadCount > 0 ? "has-unread" : ""
      } ${hasNewNotification ? "new-notification" : ""}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <span className="item-icon">
        <Icon name="bx-bell" />
        {unreadCount > 0 && (
          <span
            className="notification-badge"
            aria-label={`${unreadCount} unread notifications`}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </span>

      <div
        className={`navbar-notification-dropdown-wrapper ${isOpen ? "show" : ""}`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <NotificationDropdown
          notifications={notifications}
          announcements={announcements}
          markAsRead={handleMarkAsRead}
          markAllAsRead={handleMarkAllAsRead}
          isConnected={isConnected}
          isConnecting={isConnecting}
          hasError={hasError}
          reconnect={handleReconnect}
        />
      </div>
    </li>
  );
};

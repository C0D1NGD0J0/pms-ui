"use client";

import Link from "next/link";
import Image from "next/image";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { useAuth } from "@store/auth.store";
import { useLogout } from "@hooks/useLogout";
import { Button } from "@components/FormElements";
import { useShellMode } from "@hooks/useShellMode";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import React, { useCallback, useEffect, useState, useRef } from "react";
import {
  useSSENotificationActions,
  useSSENotifications,
} from "@src/store/sseNotification.store";

import NotificationDropdown from "../Navbar/NotificationDropdown";

const FALLBACK_AVATAR = "/assets/imgs/avatar.png";

export const AppShellTopBar: React.FC = () => {
  const logout = useLogout();
  const t = useTranslations("nav");
  const { user, isLoggedIn } = useAuth();
  const { setShellMode } = useShellMode();
  const { isVendor, isTenantPortalUser } = useUnifiedPermissions();

  const cuid = user?.client?.cuid;

  const { notifications, announcements, isConnected, isConnecting, hasError } =
    useSSENotifications();

  const {
    initializeConnection,
    markAsRead,
    markAllAsRead,
    reconnect,
    disconnectStreams,
  } = useSSENotificationActions();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isUserOpen, setIsUserOpen] = useState(false);
  const [hasNewNotification, setHasNewNotification] = useState(false);

  const notifTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const userTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const prevCountRef = useRef(0);

  useEffect(() => {
    if (cuid && isLoggedIn) {
      initializeConnection(cuid);
    } else if (!isLoggedIn) {
      disconnectStreams();
    }
  }, [cuid, isLoggedIn, initializeConnection, disconnectStreams]);

  const allNotifications = [...notifications, ...announcements];
  const unreadCount = allNotifications.filter((n) => !n.isRead).length;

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

  const handleNotifEnter = useCallback(() => {
    if (notifTimeoutRef.current) clearTimeout(notifTimeoutRef.current);
    notifTimeoutRef.current = setTimeout(() => setIsNotifOpen(true), 200);
  }, []);

  const handleNotifLeave = useCallback(() => {
    if (notifTimeoutRef.current) clearTimeout(notifTimeoutRef.current);
    notifTimeoutRef.current = setTimeout(() => setIsNotifOpen(false), 300);
  }, []);

  const handleUserEnter = useCallback(() => {
    if (userTimeoutRef.current) clearTimeout(userTimeoutRef.current);
    userTimeoutRef.current = setTimeout(() => setIsUserOpen(true), 200);
  }, []);

  const handleUserLeave = useCallback(() => {
    if (userTimeoutRef.current) clearTimeout(userTimeoutRef.current);
    userTimeoutRef.current = setTimeout(() => setIsUserOpen(false), 300);
  }, []);

  const handleMarkAsRead = useCallback(
    (nuid: string) => {
      if (cuid) markAsRead(cuid, nuid);
    },
    [cuid, markAsRead]
  );

  const handleMarkAllAsRead = useCallback(() => {
    if (cuid) markAllAsRead(cuid);
  }, [cuid, markAllAsRead]);

  const handleReconnect = useCallback(() => {
    if (cuid) reconnect(cuid);
  }, [cuid, reconnect]);

  const profileHref = isVendor
    ? `/vendors/${cuid}/${user?.vendorInfo?.vuid ?? user?.uid}/profile`
    : isTenantPortalUser
      ? `/tenants/${cuid}/${user?.uid}/profile`
      : `/profile/${user?.uid}`;

  return (
    <header className="app-shell-topbar">
      <Link href="/" className="app-shell-topbar__logo">
        <Image
          src="/assets/imgs/logo-compact-dark.svg"
          alt={user?.client?.clientDisplayName || "PropertyDesk"}
          className="app-shell-topbar__logo-img"
          width={230}
          height={48}
          priority
        />
      </Link>

      <div className="app-shell-topbar__actions">
        {/* Notification bell */}
        <div
          className={`app-shell-topbar__notif ${
            unreadCount > 0 ? "has-unread" : ""
          } ${hasNewNotification ? "new-notification" : ""}`}
          onMouseEnter={handleNotifEnter}
          onMouseLeave={handleNotifLeave}
        >
          <Button
            variant="plain"
            type="button"
            className="app-shell-topbar__icon-btn"
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            aria-label="Notifications"
          >
            <Icon name="bx-bell" />
            {unreadCount > 0 && (
              <span className="notification-badge">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Button>

          <div
            className={`navbar-notification-dropdown-wrapper ${isNotifOpen ? "show" : ""}`}
            onMouseEnter={handleNotifEnter}
            onMouseLeave={handleNotifLeave}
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
        </div>

        {/* User avatar */}
        <div
          className="app-shell-topbar__user"
          onMouseEnter={handleUserEnter}
          onMouseLeave={handleUserLeave}
        >
          <Button
            variant="plain"
            type="button"
            className="app-shell-topbar__avatar-btn"
            onClick={() => setIsUserOpen(!isUserOpen)}
            aria-label="User menu"
          >
            <Image
              src={user?.avatarUrl || FALLBACK_AVATAR}
              alt=""
              width={32}
              height={32}
              unoptimized={user?.avatarUrl?.includes("X-Amz-")}
              className="app-shell-topbar__avatar-img"
              onError={(e) => {
                (e.target as HTMLImageElement).src = FALLBACK_AVATAR;
              }}
            />
          </Button>

          <ul
            className={`navbar__dropdown-menu ${isUserOpen ? "show" : ""}`}
            onMouseEnter={handleUserEnter}
            onMouseLeave={handleUserLeave}
          >
            <li className="navbar__dropdown-user-info">
              <span className="navbar__dropdown-user-email">{user?.email}</span>
            </li>
            <li>
              <Link href={profileHref} onClick={() => setIsUserOpen(false)}>
                <Icon name="bx-user" />
                {t("profile")}
              </Link>
            </li>
            <li className="hide-on-mobile">
              <Link
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setShellMode("web");
                  setIsUserOpen(false);
                }}
              >
                <Icon name="bx-desktop" />
                {t("switchToWebView")}
              </Link>
            </li>
            <li>
              <Link href="/#" className="user-avatar__logout" onClick={logout}>
                <Icon name="bx-log-out" />
                {t("logout")}
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
};

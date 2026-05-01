"use client";
import Link from "next/link";
import Image from "next/image";
import { usePublish } from "@hooks/event";
import { EventTypes } from "@services/events";
import { useAuthActions, useAuth } from "@store/auth.store";
import { useProfileCompletion } from "@hooks/useProfileCompletion";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import React, { useCallback, useEffect, useState, useRef } from "react";
import {
  useSSENotificationActions,
  useSSENotifications,
} from "@src/store/sseNotification.store";

import NotificationDropdown from "./NotificationDropdown";

interface MenuItem {
  icon: string;
  label: string;
  href: string;
  authRequired?: boolean;
}

export const Navbar: React.FC = () => {
  const { isLoggedIn, user } = useAuth();
  const { logout } = useAuthActions();
  const publish = usePublish();
  const { currentRole, getRoleTitle, isVendor, isTenant } =
    useUnifiedPermissions();

  // Map UserRole enum value → CSS modifier string
  const ROLE_CSS: Record<number, string> = {
    6: "super-admin",
    5: "admin",
    4: "manager",
    3: "staff",
    2: "tenant",
    1: "vendor",
  };
  const roleKey =
    currentRole != null ? (ROLE_CSS[currentRole] ?? "staff") : null;
  const roleLabel = currentRole != null ? getRoleTitle() : null;
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isNotificationDropdownOpen, setIsNotificationDropdownOpen] =
    useState(false);
  const [hasNewNotification, setHasNewNotification] = useState(false);

  const { notifications, announcements, isConnected, isConnecting, hasError } =
    useSSENotifications();

  const {
    initializeConnection,
    markAsRead,
    markAllAsRead,
    reconnect,
    disconnectStreams,
  } = useSSENotificationActions();

  const { data: completionData } = useProfileCompletion();
  const notificationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const userDropdownTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const prevNotificationCountRef = useRef(0);
  const cuid = user?.client?.cuid;

  useEffect(() => {
    if (cuid && isLoggedIn) {
      initializeConnection(cuid);
    } else if (!isLoggedIn) {
      disconnectStreams();
    }
  }, [cuid, isLoggedIn, initializeConnection, disconnectStreams]);

  const handleMarkAsRead = useCallback(
    (nuid: string) => {
      if (cuid) {
        markAsRead(cuid, nuid);
      }
    },
    [cuid, markAsRead]
  );

  const handleMarkAllAsRead = useCallback(() => {
    if (cuid) {
      markAllAsRead(cuid);
    }
  }, [cuid, markAllAsRead]);

  const handleReconnect = useCallback(() => {
    if (cuid) {
      reconnect(cuid);
    }
  }, [cuid, reconnect]);

  const menuItems: MenuItem[] = [
    {
      icon: "bx-lock-alt",
      label: "Login",
      href: "/login",
      authRequired: false,
    },
    {
      icon: "bx-user-plus",
      label: "Signup",
      href: "/register",
      authRequired: false,
    },
    { icon: "bx-envelope", label: "", href: "/messages", authRequired: true },
  ];

  const handleNotificationMouseEnter = useCallback(() => {
    if (notificationTimeoutRef.current) {
      clearTimeout(notificationTimeoutRef.current);
    }
    notificationTimeoutRef.current = setTimeout(() => {
      setIsNotificationDropdownOpen(true);
    }, 200);
  }, []);

  const handleNotificationMouseLeave = useCallback(() => {
    if (notificationTimeoutRef.current) {
      clearTimeout(notificationTimeoutRef.current);
    }
    notificationTimeoutRef.current = setTimeout(() => {
      setIsNotificationDropdownOpen(false);
    }, 300);
  }, []);

  const allNotifications = [...notifications, ...announcements];
  const unreadCount = allNotifications.filter((n) => !n.isRead).length;

  // Detect new notifications and trigger shake animation
  useEffect(() => {
    if (
      allNotifications.length > prevNotificationCountRef.current &&
      prevNotificationCountRef.current > 0
    ) {
      setHasNewNotification(true);

      // Remove shake class after 2 seconds
      const timer = setTimeout(() => {
        setHasNewNotification(false);
      }, 2000);

      return () => clearTimeout(timer);
    }

    prevNotificationCountRef.current = allNotifications.length;
  }, [allNotifications.length]);

  const handleUserDropdownMouseEnter = useCallback(() => {
    if (userDropdownTimeoutRef.current) {
      clearTimeout(userDropdownTimeoutRef.current);
    }
    userDropdownTimeoutRef.current = setTimeout(() => {
      setIsUserDropdownOpen(true);
    }, 200);
  }, []);

  const handleUserDropdownMouseLeave = useCallback(() => {
    if (userDropdownTimeoutRef.current) {
      clearTimeout(userDropdownTimeoutRef.current);
    }
    userDropdownTimeoutRef.current = setTimeout(() => {
      setIsUserDropdownOpen(false);
    }, 300);
  }, []);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
    setIsUserDropdownOpen(false);
    publish(EventTypes.MOBILE_MENU_TOGGLE, {});
  };

  return (
    <nav className="navbar">
      <div className="navbar-logo">
        <Link href="/">LOGO</Link>
      </div>

      <div className="navbar-search">
        <input
          type="search"
          name="navbar-search-input"
          placeholder="Search here..."
          className="navbar-search__input"
        />
      </div>

      <ul className={`navbar-menu ${isMobileMenuOpen ? "mobile-active" : ""}`}>
        {menuItems.map((item, index) => {
          if (item.authRequired && !isLoggedIn) return null;

          // Skip non-auth items if user is logged in
          if (
            !item.authRequired &&
            isLoggedIn &&
            (item.label === "Login" || item.label === "Signup")
          )
            return null;

          return (
            <li key={index} className="navbar-menu__item">
              <span className="item-icon">
                <i className={`bx ${item.icon}`}></i>
              </span>
              <Link href={item.href}>{item.label}</Link>
            </li>
          );
        })}

        {isLoggedIn && (
          <li
            className={`navbar-menu__item navbar-notification-item ${
              unreadCount > 0 ? "has-unread" : ""
            } ${hasNewNotification ? "new-notification" : ""}`}
            onMouseEnter={handleNotificationMouseEnter}
            onMouseLeave={handleNotificationMouseLeave}
          >
            <span className="item-icon">
              <i className="bx bx-bell"></i>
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
              className={`navbar-notification-dropdown-wrapper ${
                isNotificationDropdownOpen ? "show" : ""
              }`}
              onMouseEnter={handleNotificationMouseEnter}
              onMouseLeave={handleNotificationMouseLeave}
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
        )}

        {isLoggedIn && (
          <li
            className="navbar-menu__item user-avatar"
            onMouseEnter={handleUserDropdownMouseEnter}
            onMouseLeave={handleUserDropdownMouseLeave}
          >
            <span className="item-icon">
              <div
                className={`avatar-ring${(completionData?.percent ?? 0) >= 100 ? " avatar-ring--complete" : ""}`}
                style={
                  {
                    "--ring-pct": `${completionData?.percent ?? 0}%`,
                  } as React.CSSProperties
                }
              >
                <Image
                  src={user?.avatarUrl || "/default-avatar.png"}
                  alt="User Avatar"
                  width={28}
                  height={28}
                  className="user-avatar__image"
                  style={{
                    objectFit: "cover",
                    borderRadius: "50%",
                  }}
                />
              </div>
            </span>

            {roleKey && roleLabel && (
              <span
                className={`navbar-role-badge navbar-role-badge--${roleKey}`}
              >
                {roleLabel}
              </span>
            )}

            <ul
              className={`navbar__dropdown-menu ${
                isUserDropdownOpen ? "show" : ""
              }`}
              onMouseEnter={handleUserDropdownMouseEnter}
              onMouseLeave={handleUserDropdownMouseLeave}
            >
              {roleKey && roleLabel && (
                <li className="navbar__dropdown-user-info">
                  <span className="navbar__dropdown-user-email">
                    {user?.email}
                  </span>
                  <span
                    className={`navbar-role-badge navbar-role-badge--${roleKey}`}
                  >
                    {roleLabel}
                  </span>
                </li>
              )}
              <li>
                <Link
                  href={
                    isVendor
                      ? `/vendors/${cuid}/${user?.vendorInfo?.vuid ?? user?.uid}/profile`
                      : isTenant
                        ? `/tenants/${cuid}/${user?.uid}/profile`
                        : `/profile/${user?.uid}`
                  }
                >
                  <i className="bx bx-user"></i>
                  Profile
                </Link>
              </li>
              <li>
                <Link
                  href="/#"
                  className="user-avatar__logout"
                  onClick={async () => {
                    await logout();
                    console.log("User logged out");
                    sessionStorage.removeItem("static-data-storage");
                    sessionStorage.removeItem("auth-storage");
                  }}
                >
                  <i className="bx bx-log-out"></i>
                  Logout
                </Link>
              </li>
            </ul>
          </li>
        )}
      </ul>

      <div className="menuToggle" onClick={toggleMobileMenu}>
        <span className="mobile-menu__icon">
          <i className="bx bx-menu"></i>
        </span>
      </div>
    </nav>
  );
};

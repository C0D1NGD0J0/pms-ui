"use client";
import Link from "next/link";
import Image from "next/image";
import { Icon } from "@components/Icon";
import { usePublish } from "@hooks/event";
import { useAuth } from "@store/auth.store";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useLogout } from "@hooks/useLogout";
import { authService } from "@services/auth";
import { EventTypes } from "@services/events";
import TenantLogo from "@components/TenantLogo";
import { useAuthActions } from "@store/auth.store";
import { useShellMode } from "@hooks/useShellMode";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { useNotification } from "@hooks/useNotification";
import { CURRENT_USER_QUERY_KEY } from "@utils/constants";
import { useProfileCompletion } from "@hooks/useProfileCompletion";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { LogoutFeedbackModal } from "@components/LogoutFeedbackModal";
import { LinkedAccountFormValues } from "@validations/auth.validations";
import React, { useCallback, useEffect, useState, useRef } from "react";
import { useInvalidateEntitlements } from "@hooks/useEntitlementsQuery";
import { SelectClientAccountModal } from "@components/SelectClientAccountModal";
import {
  useSSENotificationActions,
  useSSENotifications,
} from "@src/store/sseNotification.store";

import { GlobalSearch } from "./GlobalSearch";
import NotificationDropdown from "./NotificationDropdown";
import { AddLinkedAccountModal } from "./AddLinkedAccountModal";

interface MenuItem {
  icon: string;
  label: string;
  href: string;
  authRequired?: boolean;
}

export const Navbar: React.FC = () => {
  const { isLoggedIn, user } = useAuth();
  const logout = useLogout();
  const publish = usePublish();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { setClient } = useAuthActions();
  const invalidateEntitlements = useInvalidateEntitlements();
  const {
    currentRole,
    getRoleTitle,
    isVendor,
    isTenantPortalUser,
    isStaffOrAbove,
    isSuperAdmin,
  } = useUnifiedPermissions();
  const tLinked = useTranslations("nav.linkedAccount");
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();
  const { isPortalUser, setShellMode } = useShellMode();

  // Account switcher state
  const [selectedAccount, setSelectedAccount] = useState("");
  const hasMultipleAccounts = (user?.clients?.length ?? 0) > 1;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [_, setIsSwitchingAccount] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);

  // One linked account per owner, sharing a paid plan (the API enforces the same rules)
  const canAddLinkedAccount =
    isSuperAdmin &&
    (user?.clients?.length ?? 0) === 1 &&
    user?.subscription?.plan?.name !== "essential" &&
    user?.subscription?.plan?.status === "active";

  const goToAccount = useCallback(
    (activeAccount: { cuid: string; clientDisplayName: string }) => {
      setClient({
        cuid: activeAccount.cuid,
        displayName: activeAccount.clientDisplayName,
        isConnected: true,
      });
      queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
      invalidateEntitlements();
      publish(EventTypes.ACCOUNT_SWITCHED, activeAccount);
      publish(EventTypes.GET_CURRENT_USER, activeAccount);
      setIsAccountModalOpen(false);
      setIsUserDropdownOpen(false);
      router.push(`/dashboard/${activeAccount.cuid}`);
    },
    [setClient, queryClient, invalidateEntitlements, publish, router]
  );

  const addLinkedAccount = useMutation({
    mutationFn: (values: LinkedAccountFormValues) =>
      authService.addLinkedAccount(user!.client.cuid, values),
    onSuccess: (res) => {
      setIsAddAccountOpen(false);
      openNotification(
        "success",
        tLinked("created"),
        tLinked("createdMessage", {
          name: res.activeAccount.clientDisplayName,
        })
      );
      goToAccount(res.activeAccount);
    },
    onError: (error) => handleMutationError(error),
  });

  const handleAccountSwitch = useCallback(async () => {
    if (!selectedAccount || selectedAccount === user?.client?.cuid) return;
    setIsSwitchingAccount(true);
    try {
      const res = await authService.switchClientAccount(selectedAccount);
      goToAccount(res.activeAccount);
    } catch {
      // error handled by axios interceptor
    } finally {
      setIsSwitchingAccount(false);
    }
  }, [selectedAccount, user?.client?.cuid, goToAccount]);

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
    // Messages only exists per client, so the link waits until the client is known
    ...(cuid
      ? [
          {
            icon: "bx-envelope",
            label: "",
            href: `/messages/${cuid}`,
            authRequired: true,
          },
        ]
      : []),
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
        <Link href="/">
          <TenantLogo
            variant="full"
            on="dark"
            width={140}
            height={36}
            className="navbar-logo__img"
          />
        </Link>
      </div>

      <div className="navbar-search">
        {isLoggedIn && isStaffOrAbove && <GlobalSearch />}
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
                  src={user?.avatarUrl || "/assets/imgs/avatar.png"}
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
                      : isTenantPortalUser
                        ? `/tenants/${cuid}/${user?.uid}/profile`
                        : `/profile/${user?.uid}`
                  }
                >
                  <Icon name="bx-user" />
                  Profile
                </Link>
              </li>
              {hasMultipleAccounts && (
                <li>
                  <Link
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setSelectedAccount(user?.client?.cuid || "");
                      setIsAccountModalOpen(true);
                      setIsUserDropdownOpen(false);
                    }}
                  >
                    <Icon name="bx-transfer" />
                    Switch Account
                  </Link>
                </li>
              )}
              {canAddLinkedAccount && (
                <li>
                  <Link
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setIsAddAccountOpen(true);
                      setIsUserDropdownOpen(false);
                    }}
                  >
                    <Icon name="bx-plus-circle" />
                    {tLinked("menuItem")}
                  </Link>
                </li>
              )}
              {isPortalUser && (
                <li>
                  <Link
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setShellMode("app");
                      setIsUserDropdownOpen(false);
                    }}
                  >
                    <Icon name="bx-mobile-alt" />
                    Switch to App View
                  </Link>
                </li>
              )}
              <li>
                <Link
                  href="/#"
                  className="user-avatar__logout"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowLogoutModal(true);
                  }}
                >
                  <Icon name="bx-log-out" />
                  Logout
                </Link>
              </li>
            </ul>
          </li>
        )}
      </ul>

      <div className="menuToggle" onClick={toggleMobileMenu}>
        <span className="mobile-menu__icon">
          <Icon name="bx-menu" />
        </span>
      </div>

      {hasMultipleAccounts && (
        <SelectClientAccountModal
          isOpen={isAccountModalOpen}
          userAccounts={(user?.clients || []).map((c) => ({
            cuid: c.cuid,
            clientDisplayName: c.clientDisplayName ?? c.displayName,
          }))}
          selectedClient={selectedAccount}
          onSelect={setSelectedAccount}
          onCancel={() => setIsAccountModalOpen(false)}
          onConfirm={handleAccountSwitch}
        />
      )}

      {canAddLinkedAccount && (
        <AddLinkedAccountModal
          isOpen={isAddAccountOpen}
          isSubmitting={addLinkedAccount.isPending}
          onClose={() => setIsAddAccountOpen(false)}
          onSubmit={(values) => addLinkedAccount.mutate(values)}
        />
      )}

      <LogoutFeedbackModal
        isOpen={showLogoutModal}
        onLogout={() => {
          setShowLogoutModal(false);
          logout();
        }}
      />
    </nav>
  );
};

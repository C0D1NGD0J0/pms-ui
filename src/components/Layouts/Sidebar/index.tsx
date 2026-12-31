"use client";

import storage from "@utils/storage";
import { Link } from "@components/Link";
import { useEvent } from "@hooks/event";
import { useTheme } from "@theme/index";
import { useTranslations } from "next-intl";
import { useAuth } from "@store/auth.store";
import { useLogout } from "@hooks/useLogout";
import { usePathname } from "next/navigation";
import { EventTypes } from "@services/events";
import { userService } from "@services/users";
import React, { useEffect, useState } from "react";
import { getApiErrorMessage } from "@utils/helpers";
import { useNotification } from "@hooks/useNotification";
import { CURRENT_USER_QUERY_KEY } from "@utils/constants";
import { useMenuItems, MenuItem } from "@hooks/useMenuItems";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export const Sidebar = () => {
  const t = useTranslations("nav");

  // Explains the dot: shown on hover anywhere on the nav item, read by screen readers
  const getUnreadHint = (item: MenuItem) => {
    const info = labelsWithUnread.get(item.label);
    if (!info || isActive(item.path)) return undefined;
    return t("unreadHint", { count: info.count, title: info.latestTitle });
  };

  const renderUnreadDot = (hint?: string) =>
    hint ? (
      <span className="sidebar__notif-dot" role="status" aria-label={hint} />
    ) : null;
  const logout = useLogout();
  const { isLoggedIn, user, client } = useAuth();
  const [isUsersDropdownOpen, setIsUsersDropdownOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  // The profile is the theme's source of truth on load (AppBootstrap), so the
  // toggle saves there too — localStorage alone was overwritten on refresh.
  // A toggle made while a save is in flight is saved once that one settles
  const queuedThemeRef = React.useRef<"light" | "dark" | null>(null);
  const saveThemeMutation = useMutation({
    mutationFn: (newTheme: "light" | "dark") =>
      userService.updateUserProfile(client!.cuid, user!.uid, {
        settings: { theme: newTheme },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY }),
    onSettled: (_data, _error, savedTheme) => {
      const queued = queuedThemeRef.current;
      queuedThemeRef.current = null;
      if (queued && queued !== savedTheme) saveThemeMutation.mutate(queued);
    },
    onError: (error: any) =>
      openNotification(
        "error",
        "Theme Not Saved",
        getApiErrorMessage(
          error,
          "Your theme changed, but it couldn't be saved to your profile."
        )
      ),
  });

  const handleThemeToggle = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    toggleTheme();
    if (!client?.cuid || !user?.uid) return;
    if (saveThemeMutation.isPending) {
      queuedThemeRef.current = newTheme;
    } else {
      saveThemeMutation.mutate(newTheme);
    }
  };
  const { menuSections, getResolvedPath, labelsWithUnread, featuresLoading } =
    useMenuItems();
  const sidebarRef = React.useRef<HTMLElement>(null);
  const pathname = usePathname();

  const updateMainElementClass = (collapsed: boolean) => {
    if (sidebarRef.current) {
      const mainElement = sidebarRef.current.closest(".main");
      if (mainElement) {
        if (collapsed) {
          mainElement.classList.add("sidebar-collapsed");
        } else {
          mainElement.classList.remove("sidebar-collapsed");
        }
      }
    }
  };

  useEffect(() => {
    const isCollapsed = storage.get<boolean>("sidebarCollapsed", "local");

    if (isCollapsed !== null) {
      setIsSidebarCollapsed(isCollapsed);
      setTimeout(() => updateMainElementClass(isCollapsed), 0);
    }
  }, []);

  const toggleSidebar = () => {
    const newState = !isSidebarCollapsed;
    setIsSidebarCollapsed(newState);
    storage.set("sidebarCollapsed", newState, "local");
    updateMainElementClass(newState);
  };

  const mainMenuSection = menuSections.find(
    (section) => section.type === "main"
  );
  const dropdownSection = menuSections.find(
    (section) => section.type === "dropdown"
  );
  const bottomMenuSection = menuSections.find(
    (section) => section.type === "bottom"
  );

  const bottomMenuItems = [
    ...(bottomMenuSection?.items || []),
    {
      path: "#",
      icon: "bx bx-log-out",
      label: "logout",
      onClick: (e: React.MouseEvent) => {
        e.preventDefault();
        if (isLoggedIn) {
          logout();
        }
      },
    },
  ];

  const toggleUsersDropdown = (e: React.MouseEvent) => {
    e.preventDefault();

    if (isSidebarCollapsed) {
      setIsSidebarCollapsed(false);
      storage.set("sidebarCollapsed", false, "local");
      updateMainElementClass(false);
      setTimeout(() => {
        setIsUsersDropdownOpen(true);
      }, 150);
    } else {
      setIsUsersDropdownOpen(!isUsersDropdownOpen);
    }
  };

  const isActive = (path: string | ((user: any) => string)) => {
    const resolvedPath = getResolvedPath(path);
    return pathname === resolvedPath || pathname.startsWith(resolvedPath + "/");
  };

  // Highlight the Users header on any users page — the sub-item's own active
  // state is hidden whenever the dropdown is closed.
  const isUsersSectionActive = pathname.startsWith("/users/");

  useEffect(() => {
    if (isSidebarCollapsed && isUsersDropdownOpen) {
      setIsUsersDropdownOpen(false);
    }
  }, [isSidebarCollapsed, isUsersDropdownOpen]);

  useEffect(() => {
    setIsUsersDropdownOpen(false);
    setIsMobileMenuOpen(false);
  }, [pathname]);

  useEvent(EventTypes.MOBILE_MENU_TOGGLE, () => {
    setIsMobileMenuOpen((prev) => !prev);
  });

  return (
    <>
      <div
        className={`sidebar-overlay ${isMobileMenuOpen ? "show" : ""}`}
        onClick={() => setIsMobileMenuOpen(false)}
      />
      <aside
        ref={sidebarRef}
        className={`sidebar ${isSidebarCollapsed ? "close" : ""} ${
          isMobileMenuOpen ? "mobile-open" : ""
        }`}
      >
        <div
          className="sidebar-toggle"
          onClick={toggleSidebar}
          title={
            isSidebarCollapsed ? t("sidebar.expand") : t("sidebar.collapse")
          }
        >
          <i
            className={`bx ${
              isSidebarCollapsed ? "bx-chevron-right" : "bx-chevron-left"
            }`}
          ></i>
        </div>
        <ul className="sidebar__navbar">
          {mainMenuSection && mainMenuSection.items.length > 0 && (
            <li className="sidebar__section-label">
              {t("sections.management")}
            </li>
          )}
          {mainMenuSection?.items.map((item) => {
            const resolvedPath = getResolvedPath(item.path);

            if (item.locked && !featuresLoading) {
              return (
                <li
                  key={typeof item.path === "string" ? item.path : item.label}
                  className={`sidebar__navbar-item sidebar__navbar-item--locked ${
                    isActive(item.path) ? "active" : ""
                  }`}
                >
                  <span>
                    <i className={`${item.icon} icon`}></i>
                  </span>
                  {/* Opens the page, which shows what upgrading unlocks */}
                  <Link
                    href={resolvedPath}
                    className="sidebar__locked-label"
                    title={t(item.label)}
                  >
                    <span className="sidebar__label">{t(item.label)}</span>
                    <i className="bx bx-lock-alt sidebar__lock-icon"></i>
                  </Link>
                </li>
              );
            }

            return (
              <li
                key={typeof item.path === "string" ? item.path : item.label}
                className={`sidebar__navbar-item ${
                  isActive(item.path) ? "active" : ""
                }`}
                {...(item.tourId && { "data-tour-id": item.tourId })}
              >
                <span>
                  <i className={`${item.icon} icon`}></i>
                </span>
                <Link
                  href={resolvedPath}
                  title={getUnreadHint(item) ?? t(item.label)}
                >
                  <span className="sidebar__label">{t(item.label)}</span>
                  {renderUnreadDot(getUnreadHint(item))}
                </Link>
              </li>
            );
          })}

          {dropdownSection && dropdownSection.items.length > 0 && (
            <li
              className={`sidebar__navbar-item sidebar__dropdown ${
                isUsersDropdownOpen ? "open-dd" : ""
              } ${isUsersSectionActive ? "section-active" : ""}`}
            >
              <div className="sidebar__dropdown-header">
                <span>
                  <i className={`${dropdownSection.icon} icon`}></i>
                </span>
                <Link
                  href="#!"
                  className="dropdown-toggle"
                  onClick={toggleUsersDropdown}
                  title={
                    dropdownSection.title ? t(dropdownSection.title) : undefined
                  }
                >
                  <span className="sidebar__label">
                    {dropdownSection.title ? t(dropdownSection.title) : ""}
                  </span>
                  <i
                    className={`bx bx-chevron-down dropdown-icon ${
                      isUsersDropdownOpen ? "rotate-180" : ""
                    }`}
                  ></i>
                </Link>
              </div>
              <ul className="sidebar__dropdown-menu">
                {dropdownSection.items.map((item) => {
                  const resolvedPath = getResolvedPath(item.path);
                  return (
                    <li
                      key={
                        typeof item.path === "string" ? item.path : item.label
                      }
                      className={`sidebar__dropdown-item ${
                        isActive(item.path) ? "active" : ""
                      }`}
                    >
                      <span>
                        <i className={`${item.icon} icon`}></i>
                      </span>
                      <Link
                        href={resolvedPath}
                        title={getUnreadHint(item) ?? item.label}
                      >
                        <span className="sidebar__label">{item.label}</span>
                        {renderUnreadDot(getUnreadHint(item))}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          )}

          <div className="sidebar__bottoms">
            {bottomMenuItems.length > 0 && (
              <li className="sidebar__section-label">
                {t("sections.account")}
              </li>
            )}
            {bottomMenuItems.map((item) => {
              const resolvedPath = getResolvedPath(item.path);
              return (
                <li
                  key={typeof item.path === "string" ? item.path : item.label}
                  className={`sidebar__navbar-item ${
                    isActive(item.path) ? "active" : ""
                  }`}
                  {...(item.tourId && { "data-tour-id": item.tourId })}
                >
                  <span>
                    <i className={`${item.icon} icon`}></i>
                  </span>
                  {item.onClick ? (
                    <Link
                      href={resolvedPath}
                      onClick={item.onClick}
                      title={getUnreadHint(item) ?? t(item.label)}
                    >
                      <span className="sidebar__label">{t(item.label)}</span>
                      {renderUnreadDot(getUnreadHint(item))}
                    </Link>
                  ) : (
                    <Link
                      href={resolvedPath}
                      title={getUnreadHint(item) ?? t(item.label)}
                    >
                      <span className="sidebar__label">{t(item.label)}</span>
                      {renderUnreadDot(getUnreadHint(item))}
                    </Link>
                  )}
                </li>
              );
            })}
          </div>
          <div className="sidebar__bottom">
            <li className="sidebar__navbar-item theme-item">
              <div className="theme">
                <div className="theme__icons">
                  <i
                    className={`bx ${theme === "dark" ? "bx-sun" : "bx-moon"}`}
                  ></i>
                </div>
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    id="theme-toggle"
                    className="toggle-checkbox"
                    checked={theme === "dark"}
                    onChange={handleThemeToggle}
                  />
                  <span className="switch"></span>
                </label>
              </div>
            </li>
          </div>
        </ul>
      </aside>
    </>
  );
};

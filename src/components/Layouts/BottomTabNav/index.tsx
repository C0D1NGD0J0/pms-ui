"use client";

import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { useLogout } from "@hooks/useLogout";
import { usePathname } from "next/navigation";
import React, { useState, useMemo } from "react";
import { Button } from "@components/FormElements";
import { useShellMode } from "@hooks/useShellMode";
import { usePWAInstall } from "@hooks/usePWAInstall";
import { useMenuItems, MenuItem } from "@hooks/useMenuItems";

import { BottomSheet } from "../BottomSheet";

const MAX_PRIMARY_TABS = 4;

// Plan-locked items (shown to admins only) get a lock, like the desktop sidebar
const tabIcon = (item: MenuItem) =>
  item.locked ? "bx-lock-alt" : item.icon.replace("bx ", "");

export const BottomTabNav: React.FC = () => {
  const pathname = usePathname();
  const logout = useLogout();
  const { setShellMode } = useShellMode();
  const { canInstall, promptInstall } = usePWAInstall();
  const t = useTranslations("nav");
  const { menuSections, getResolvedPath, labelsWithUnread } = useMenuItems();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  // Collect all visible main-section items (tenant or vendor menu)
  const allItems = useMemo(() => {
    const mainSections = menuSections.filter((s) => s.type === "main");
    const items: MenuItem[] = [];

    for (const section of mainSections) {
      for (const item of section.items) {
        items.push(item);
      }
    }

    return items;
  }, [menuSections]);

  const { primaryTabs, overflowItems } = useMemo(() => {
    const tabs = allItems
      .filter((item) => !item.inMoreMenu)
      .slice(0, MAX_PRIMARY_TABS);
    const tabSet = new Set(tabs);
    return {
      primaryTabs: tabs,
      overflowItems: allItems.filter((item) => !tabSet.has(item)),
    };
  }, [allItems]);

  const isTabActive = (item: MenuItem): boolean => {
    const resolved = getResolvedPath(item.path);
    return pathname.startsWith(resolved);
  };

  const isMoreActive = overflowItems.some((item) => isTabActive(item));

  return (
    <>
      <nav className="bottom-tab-nav" aria-label="Main navigation">
        {primaryTabs.map((item) => {
          const resolved = getResolvedPath(item.path);
          const active = isTabActive(item);
          const unread = labelsWithUnread.get(item.label);
          const unreadHint = unread
            ? t("unreadHint", {
                count: unread.count,
                title: unread.latestTitle,
              })
            : undefined;

          return (
            <Link
              key={item.label}
              href={resolved}
              className={`bottom-tab-nav__item${active ? " bottom-tab-nav__item--active" : ""}`}
              title={unreadHint}
            >
              <span className="bottom-tab-nav__icon-wrapper">
                <Icon name={tabIcon(item)} />
                {unread && (
                  <span
                    className="bottom-tab-nav__badge"
                    role="status"
                    aria-label={unreadHint}
                  />
                )}
              </span>
              <span className="bottom-tab-nav__label">
                {/* Short labels fit a phone tab; the full name is for menus */}
                {t.has(`tabs.${item.label}`)
                  ? t(`tabs.${item.label}`)
                  : t(item.label)}
              </span>
            </Link>
          );
        })}

        <Button
          variant="plain"
          type="button"
          className={`bottom-tab-nav__item${isMoreActive ? " bottom-tab-nav__item--active" : ""}${isMoreOpen ? " bottom-tab-nav__item--active" : ""}`}
          onClick={() => setIsMoreOpen(true)}
          aria-label={t("moreOptions")}
        >
          <span className="bottom-tab-nav__icon-wrapper">
            <Icon name="bx-dots-horizontal-rounded" />
          </span>
          <span className="bottom-tab-nav__label">{t("more")}</span>
        </Button>
      </nav>

      <BottomSheet
        isOpen={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
        title={t("more")}
      >
        <ul className="bottom-sheet__menu">
          {overflowItems.map((item) => {
            const resolved = getResolvedPath(item.path);
            const active = isTabActive(item);

            return (
              <li key={item.label}>
                <Link
                  href={resolved}
                  className={`bottom-sheet__menu-item${active ? " bottom-sheet__menu-item--active" : ""}`}
                  onClick={() => setIsMoreOpen(false)}
                >
                  <Icon name={tabIcon(item)} />
                  <span>{t(item.label)}</span>
                </Link>
              </li>
            );
          })}

          <li className="bottom-sheet__divider" />

          {canInstall && (
            <li>
              <Button
                variant="plain"
                type="button"
                className="bottom-sheet__menu-item"
                onClick={() => {
                  setIsMoreOpen(false);
                  promptInstall();
                }}
              >
                <Icon name="bx-download" />
                <span>{t("installApp")}</span>
              </Button>
            </li>
          )}

          <li className="hide-on-mobile">
            <Button
              variant="plain"
              type="button"
              className="bottom-sheet__menu-item"
              onClick={() => {
                setShellMode("web");
                setIsMoreOpen(false);
              }}
            >
              <Icon name="bx-desktop" />
              <span>{t("switchToWebView")}</span>
            </Button>
          </li>

          <li>
            <Button
              variant="plain"
              type="button"
              className="bottom-sheet__menu-item bottom-sheet__menu-item--danger"
              onClick={() => {
                setIsMoreOpen(false);
                logout();
              }}
            >
              <Icon name="bx-log-out" />
              <span>{t("logout")}</span>
            </Button>
          </li>
        </ul>
      </BottomSheet>
    </>
  );
};

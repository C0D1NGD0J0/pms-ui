"use client";

import { useMemo } from "react";
import { ICurrentUser } from "@interfaces/auth.interface";
import { useSSENotifications } from "@store/sseNotification.store";

import { useCurrentUser } from "./useCurrentUser";
import { useUnifiedPermissions } from "./useUnifiedPermissions";

const NOTIF_TYPE_TO_LABELS: Record<string, string[]> = {
  maintenance: ["Service Requests", "Jobs"],
  payment: ["Payments", "Earnings"],
  lease: ["Leases"],
  property: ["Properties"],
  message: ["Messages"],
};

export interface MenuItem {
  path: string | ((user: ICurrentUser | null | undefined) => string);
  icon: string;
  label: string;
  visible?: boolean | ((user: ICurrentUser | null | undefined) => boolean);
  onClick?: (e: React.MouseEvent) => void;
}

export interface MenuSection {
  type: "main" | "dropdown" | "bottom";
  items: MenuItem[];
  title?: string;
  icon?: string;
  isDropdown?: boolean;
}

export const useMenuItems = () => {
  const { user: currentUser } = useCurrentUser();
  const permissions = useUnifiedPermissions();
  const { notifications, announcements } = useSSENotifications();

  const labelsWithUnread = useMemo(() => {
    const set = new Set<string>();
    const allNotifs = [...notifications, ...announcements];
    for (const n of allNotifs) {
      if (n.isRead) continue;
      const category = n.metadata?.category || n.type;
      const labels = NOTIF_TYPE_TO_LABELS[category];
      if (labels) {
        for (const label of labels) {
          set.add(label);
        }
      }
    }
    return set;
  }, [notifications, announcements]);

  const uid = currentUser?.uid;
  const cuid = currentUser?.client?.cuid;
  const vendorUid = currentUser?.vendorInfo?.vuid ?? currentUser?.uid;
  const isPortalUser = permissions.isTenant || permissions.isVendor;
  const isPrimaryVendor = currentUser?.vendorInfo?.isPrimaryVendor === true;

  const menuSections: MenuSection[] = [
    {
      type: "main",
      items: [
        {
          path: `/tenants/${cuid}/${uid}/dashboard`,
          icon: "bx bxs-dashboard",
          label: "Dashboard",
          visible: () => permissions.isTenant && !!uid && !!cuid,
        },
        {
          path: `/tenants/${cuid}/${uid}/lease`,
          icon: "bx bx-book-open",
          label: "Leases",
          visible: () => permissions.isTenant && !!uid && !!cuid,
        },
        {
          path: `/tenants/${cuid}/${uid}/payments`,
          icon: "bx bx-wallet",
          label: "Payments",
          visible: () => permissions.isTenant && !!uid && !!cuid,
        },
        {
          path: `/tenants/${cuid}/${uid}/guest-requests`,
          icon: "bx bx-user-check",
          label: "Guest Passes",
          visible: () => permissions.isTenant && !!uid && !!cuid,
        },
        {
          path: `/tenants/${cuid}/${uid}/service-requests`,
          icon: "bx bx-wrench",
          label: "Service Requests",
          visible: () => permissions.isTenant && !!uid && !!cuid,
        },
      ],
    },
    {
      type: "main",
      items: [
        {
          path: `/vendors/${cuid}/${vendorUid}/dashboard`,
          icon: "bx bxs-dashboard",
          label: "Dashboard",
          visible: () => permissions.isVendor && !!vendorUid && !!cuid,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/jobs`,
          icon: "bx bx-briefcase",
          label: "Jobs",
          visible: () => permissions.isVendor && !!vendorUid && !!cuid,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/payments`,
          icon: "bx bx-wallet",
          label: "Earnings",
          visible: () =>
            permissions.isVendor && !!vendorUid && !!cuid && isPrimaryVendor,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/service-requests`,
          icon: "bx bx-wrench",
          label: "Service Requests",
          visible: () =>
            permissions.isVendor && !!vendorUid && !!cuid && isPrimaryVendor,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/messages`,
          icon: "bx bx-message-square-dots",
          label: "Messages",
          visible: () => permissions.isVendor && !!vendorUid && !!cuid,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/team-members`,
          icon: "bx bx-group",
          label: "Team",
          visible: () =>
            permissions.isVendor && !!vendorUid && !!cuid && isPrimaryVendor,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/account`,
          icon: "bx bx-cog",
          label: "Account",
          visible: () =>
            permissions.isVendor && !!vendorUid && !!cuid && isPrimaryVendor,
        },
      ],
    },
    {
      type: "main",
      items: [
        {
          path: "/dashboard",
          icon: "bx bxs-dashboard",
          label: "Dashboard",
          visible: () => !isPortalUser && permissions.canAccess("dashboard"),
        },
        {
          path: `/properties/${currentUser?.client.cuid}`,
          icon: "bx bx-building-house",
          label: "Properties",
          visible: () => permissions.canAccess("properties"),
        },
        {
          path: `/leases/${currentUser?.client.cuid}`,
          icon: "bx bx-book-open",
          label: "Leases",
          visible: () => permissions.canAccess("leases"),
        },
        {
          path: `/service_requests/${currentUser?.client.cuid}`,
          icon: "bx bx-wrench",
          label: "Service Requests",
          visible: () =>
            !isPortalUser && permissions.canAccess("service_requests"),
        },
        {
          path: `/visitor_requests/${currentUser?.client.cuid}`,
          icon: "bx bx-user-check",
          label: "Visitor Requests",
          visible: () =>
            !isPortalUser && permissions.canAccess("visitor_requests"),
        },
        {
          path: `/messages/${currentUser?.client.cuid}`,
          icon: "bx bx-message-square-dots",
          label: "Messages",
          visible: () => !isPortalUser && permissions.canAccess("messages"),
        },
        {
          path: "/viewings",
          icon: "bx bx-street-view",
          label: "Viewings",
          visible: () => !isPortalUser && permissions.canAccess("viewings"),
        },
      ],
    },
    {
      title: "Users",
      type: "dropdown",
      icon: "bx bx-group",
      isDropdown: true,
      items: [
        {
          path: `/users/${currentUser?.client.cuid}/tenants`,
          icon: "bx bx-group",
          label: "Tenants",
          visible: () => permissions.canAccess("users.tenants"),
        },
        {
          path: `/users/${currentUser?.client.cuid}/vendors`,
          icon: "bx bx-building",
          label: "Vendors",
          visible: () => permissions.canAccess("users.vendors"),
        },
        {
          path: `/users/${currentUser?.client.cuid}/staff`,
          icon: "bx bx-id-card",
          label: "Employees",
          visible: () => permissions.canAccess("users.employees"),
        },
        {
          path: `/users/${currentUser?.client.cuid}/add-users`,
          icon: "bx bx-plus",
          label: "Add Users",
          visible: () => permissions.canAccess("users.add"),
        },
      ],
    },
    {
      type: "bottom",
      items: [
        {
          path: `/client/${currentUser?.client.cuid}/account_settings`,
          icon: "bx bx-cog",
          label: "Account",
          visible: () =>
            permissions.canAccess("settings.client") &&
            !!currentUser?.client.cuid,
        },
        {
          path: `/payments/${currentUser?.client.cuid}`,
          icon: "bx bx-wallet",
          label: "Payments",
          visible: () => !isPortalUser && permissions.canAccess("wallet"),
        },
      ],
    },
  ];

  const getResolvedPath = (
    pathOrFunction: string | ((user: ICurrentUser | null | undefined) => string)
  ): string => {
    if (typeof pathOrFunction === "function") {
      return pathOrFunction(currentUser);
    }
    return pathOrFunction;
  };

  const isItemVisible = (
    visibilityRule:
      | boolean
      | ((user: ICurrentUser | null | undefined) => boolean)
      | undefined
  ): boolean => {
    if (visibilityRule === undefined) return true;
    if (typeof visibilityRule === "boolean") return visibilityRule;
    return visibilityRule(currentUser);
  };

  const getVisibleMenuItems = (section: MenuSection): MenuItem[] => {
    return section.items.filter((item) => isItemVisible(item.visible));
  };

  const getVisibleMenuSections = (): MenuSection[] => {
    return menuSections
      .map((section) => ({
        ...section,
        items: getVisibleMenuItems(section),
      }))
      .filter((section) => section.items.length > 0);
  };

  return {
    menuSections: getVisibleMenuSections(),
    getResolvedPath,
    isItemVisible,
    labelsWithUnread,
    currentUser,
  };
};

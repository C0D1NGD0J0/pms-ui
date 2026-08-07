"use client";

import { useMemo } from "react";
import { ICurrentUser } from "@interfaces/auth.interface";
import { useSSENotifications } from "@store/sseNotification.store";

import { useEntitlements } from "./contexts";
import { useCurrentUser } from "./useCurrentUser";
import { useUnifiedPermissions } from "./useUnifiedPermissions";

const NOTIF_TYPE_TO_LABELS: Record<string, string[]> = {
  maintenance: ["serviceRequests", "jobs"],
  inspection: ["inspections"],
  payment: ["payments", "earnings"],
  lease: ["leases"],
  property: ["properties"],
  message: ["messages"],
};

export interface MenuItem {
  path: string | ((user: ICurrentUser | null | undefined) => string);
  icon: string;
  label: string;
  visible?: boolean | ((user: ICurrentUser | null | undefined) => boolean);
  onClick?: (e: React.MouseEvent) => void;
  locked?: boolean;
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
  const { hasFeature } = useEntitlements();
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
  console.log("isPrimaryVendor", currentUser);
  const menuSections: MenuSection[] = [
    {
      type: "main",
      items: [
        {
          path: `/tenants/${cuid}/${uid}/dashboard`,
          icon: "bx bxs-dashboard",
          label: "dashboard",
          visible: () => permissions.isTenant && !!uid && !!cuid,
        },
        {
          path: `/tenants/${cuid}/${uid}/lease`,
          icon: "bx bx-book-open",
          label: "leases",
          visible: () => permissions.isTenant && !!uid && !!cuid,
        },
        {
          path: `/tenants/${cuid}/${uid}/service-requests`,
          icon: "bx bx-wrench",
          label: "serviceRequests",
          visible: () => permissions.isTenant && !!uid && !!cuid,
        },
        {
          path: `/tenants/${cuid}/${uid}/payments`,
          icon: "bx bx-wallet",
          label: "payments",
          visible: () => permissions.isTenant && !!uid && !!cuid,
        },
        {
          path: `/tenants/${cuid}/${uid}/inspections`,
          icon: "bx bx-search-alt",
          label: "inspections",
          visible: () => permissions.isTenant && !!uid && !!cuid,
          locked: !(currentUser?.client?.tenantFeatures?.inspections ?? true),
        },
        {
          path: `/tenants/${cuid}/${uid}/guest-requests`,
          icon: "bx bx-user-check",
          label: "guestPasses",
          visible: () => permissions.isTenant && !!uid && !!cuid,
          locked: !hasFeature("guestPassService"),
        },
      ],
    },
    {
      type: "main",
      items: [
        {
          path: `/vendors/${cuid}/${vendorUid}/dashboard`,
          icon: "bx bxs-dashboard",
          label: "dashboard",
          visible: () => permissions.isVendor && !!vendorUid && !!cuid,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/jobs`,
          icon: "bx bx-briefcase",
          label: "jobs",
          visible: () => permissions.isVendor && !!vendorUid && !!cuid,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/payments`,
          icon: "bx bx-wallet",
          label: "earnings",
          visible: () =>
            permissions.isVendor && !!vendorUid && !!cuid && isPrimaryVendor,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/service-requests`,
          icon: "bx bx-wrench",
          label: "serviceRequests",
          visible: () =>
            permissions.isVendor && !!vendorUid && !!cuid && isPrimaryVendor,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/messages`,
          icon: "bx bx-message-square-dots",
          label: "messages",
          visible: () => permissions.isVendor && !!vendorUid && !!cuid,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/team-members`,
          icon: "bx bx-group",
          label: "team",
          visible: () =>
            permissions.isVendor && !!vendorUid && !!cuid && isPrimaryVendor,
        },
        {
          path: `/vendors/${cuid}/${vendorUid}/account`,
          icon: "bx bx-cog",
          label: "account",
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
          label: "dashboard",
          visible: () => !isPortalUser && permissions.canAccess("dashboard"),
        },
        {
          path: `/properties/${currentUser?.client.cuid}`,
          icon: "bx bx-building-house",
          label: "properties",
          visible: () => permissions.canAccess("properties"),
        },
        {
          path: `/leases/${currentUser?.client.cuid}`,
          icon: "bx bx-book-open",
          label: "leases",
          visible: () => permissions.canAccess("leases"),
        },
        {
          path: `/service_requests/${currentUser?.client.cuid}`,
          icon: "bx bx-wrench",
          label: "serviceRequests",
          visible: () =>
            !isPortalUser && permissions.canAccess("service_requests"),
          locked: !hasFeature("maintenanceRequestService"),
        },
        {
          path: `/visitor_requests/${currentUser?.client.cuid}`,
          icon: "bx bx-user-check",
          label: "visitorRequests",
          visible: () =>
            !isPortalUser && permissions.canAccess("visitor_requests"),
          locked: !hasFeature("guestPassService"),
        },
        {
          path: `/messages/${currentUser?.client.cuid}`,
          icon: "bx bx-message-square-dots",
          label: "messages",
          visible: () => !isPortalUser && permissions.canAccess("messages"),
        },
        {
          path: `/inspections/${currentUser?.client.cuid}`,
          icon: "bx bx-search-alt",
          label: "inspections",
          locked: !hasFeature("inspectionService"),
          visible: () => !isPortalUser && permissions.canAccess("inspections"),
        },
      ],
    },
    {
      title: "users",
      type: "dropdown",
      icon: "bx bx-group",
      isDropdown: true,
      items: [
        {
          path: `/users/${currentUser?.client.cuid}/tenants`,
          icon: "bx bx-group",
          label: "tenants",
          visible: () => permissions.canAccess("users.tenants"),
        },
        {
          path: `/users/${currentUser?.client.cuid}/vendors`,
          icon: "bx bx-building",
          label: "vendors",
          visible: () => permissions.canAccess("users.vendors"),
        },
        {
          path: `/users/${currentUser?.client.cuid}/staff`,
          icon: "bx bx-id-card",
          label: "employees",
          visible: () => permissions.canAccess("users.employees"),
        },
        {
          path: `/users/${currentUser?.client.cuid}/add-users`,
          icon: "bx bx-plus",
          label: "addUsers",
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
          label: "account",
          visible: () =>
            permissions.canAccess("settings.client") &&
            !!currentUser?.client.cuid,
        },
        {
          path: `/payments/${currentUser?.client.cuid}`,
          icon: "bx bx-wallet",
          label: "payments",
          visible: () => !isPortalUser && permissions.canAccess("wallet"),
        },
        {
          path: "/admin/dev/email-templates",
          icon: "bx bx-palette",
          label: "emailTemplates",
          visible: () => permissions.isRootAdmin && !!cuid,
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
    if (!currentUser?.client.cuid) return [];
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

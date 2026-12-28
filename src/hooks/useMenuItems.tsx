"use client";

import { useMemo } from "react";
import { ICurrentUser } from "@interfaces/auth.interface";
import { useSSENotifications } from "@store/sseNotification.store";

import { useEntitlements } from "./contexts";
import { useCurrentUser } from "./useCurrentUser";
import { useFacilityAccess } from "./useFacilityAccess";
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
  tourId?: string;
  // App shell only: keep the item under "More" so later items can take its bottom tab
  inMoreMenu?: boolean;
}

export interface UnreadNavInfo {
  count: number;
  latestTitle: string;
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
  const { hasFeature, entitlementsLoading } = useEntitlements();
  const { notifications, announcements } = useSSENotifications();

  // Per nav label: how many unread notifications point at it, and the newest
  // one's title, so the dot can say why it is there
  const labelsWithUnread = useMemo(() => {
    const unreadByLabel = new Map<string, UnreadNavInfo>();
    const allNotifs = [...notifications, ...announcements];
    for (const n of allNotifs) {
      if (n.isRead) continue;
      const category = n.metadata?.category || n.type;
      const labels = NOTIF_TYPE_TO_LABELS[category];
      if (labels) {
        for (const label of labels) {
          const existing = unreadByLabel.get(label);
          unreadByLabel.set(label, {
            count: (existing?.count ?? 0) + 1,
            latestTitle: existing?.latestTitle ?? n.title,
          });
        }
      }
    }
    return unreadByLabel;
  }, [notifications, announcements]);

  const uid = currentUser?.uid;
  const cuid = currentUser?.client?.cuid;
  const vendorUid = currentUser?.vendorInfo?.vuid ?? currentUser?.uid;
  const isPortalUser = permissions.isTenantPortalUser || permissions.isVendor;
  // Unit owners use the tenant portal but only for their unit, bills and service requests
  const isPortalMember = permissions.isTenantPortalUser && !!uid && !!cuid;
  const isPortalTenant = permissions.isTenant && !!uid && !!cuid;
  const { walletOn: facilityWalletOn, isSwitchedOff: facilitySwitchedOff } =
    useFacilityAccess();
  const isPrimaryVendor = currentUser?.vendorInfo?.isPrimaryVendor === true;
  const menuSections: MenuSection[] = [
    {
      type: "main",
      items: [
        {
          path: `/tenants/${cuid}/${uid}/dashboard`,
          icon: "bx bxs-dashboard",
          label: "dashboard",
          visible: () => isPortalMember,
        },
        {
          path: `/tenants/${cuid}/${uid}/my-unit`,
          icon: "bx bx-building-house",
          label: "myUnit",
          visible: () => permissions.isUnitOwner && isPortalMember,
        },
        {
          path: `/tenants/${cuid}/${uid}/lease`,
          icon: "bx bx-book-open",
          label: "leases",
          tourId: "nav-lease",
          visible: () => isPortalTenant,
        },
        {
          path: `/tenants/${cuid}/${uid}/service-requests`,
          icon: "bx bx-wrench",
          label: "serviceRequests",
          tourId: "nav-service-requests",
          // Portal users can't upgrade, so a feature missing from the plan is just hidden
          visible: () =>
            isPortalMember && hasFeature("maintenanceRequestService"),
          // Owners mostly come for their facility wallet, so it gets this tab instead
          inMoreMenu: permissions.isUnitOwner && facilityWalletOn,
        },
        {
          path: `/tenants/${cuid}/${uid}/payments`,
          icon: "bx bx-wallet",
          label: "payments",
          tourId: "nav-payments",
          visible: () => isPortalMember,
        },
        {
          path: `/tenants/${cuid}/${uid}/inspections`,
          icon: "bx bx-search-alt",
          label: "inspections",
          tourId: "nav-inspections",
          visible: () => isPortalTenant && hasFeature("inspectionService"),
          locked: !(currentUser?.client?.tenantFeatures?.inspections ?? true),
        },
        {
          path: `/tenants/${cuid}/${uid}/guest-requests`,
          icon: "bx bx-user-check",
          label: "guestPasses",
          visible: () => isPortalTenant,
          locked: !hasFeature("guestPassService"),
        },
        {
          path: `/tenants/${cuid}/${uid}/facility`,
          icon: "bx bx-droplet",
          label: "serviceCharge",
          // Never an upsell: hidden unless the plan has it and the PM hasn't switched it off
          visible: () => isPortalMember && facilityWalletOn,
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
          tourId: "nav-service-requests",
          visible: () =>
            permissions.isVendor && !!vendorUid && !!cuid && isPrimaryVendor,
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
          tourId: "nav-properties",
          visible: () => permissions.canAccess("properties"),
        },
        {
          path: `/leases/${currentUser?.client.cuid}`,
          icon: "bx bx-book-open",
          label: "leases",
          tourId: "nav-leases",
          visible: () => permissions.canAccess("leases"),
        },
        {
          path: `/service_requests/${currentUser?.client.cuid}`,
          icon: "bx bx-wrench",
          label: "serviceRequests",
          tourId: "nav-service-requests",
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
          visible: () => false, // v1.2: in-app messaging
        },
        {
          path: `/inspections/${currentUser?.client.cuid}`,
          icon: "bx bx-search-alt",
          label: "inspections",
          tourId: "nav-inspections",
          locked: !hasFeature("inspectionService"),
          visible: () => !isPortalUser && permissions.canAccess("inspections"),
        },
        {
          path: `/reports/${currentUser?.client.cuid}`,
          icon: "bx bx-bar-chart-alt-2",
          label: "reports",
          locked: !hasFeature("reportingAnalytics"),
          visible: () => !isPortalUser && permissions.canAccess("reports"),
        },
        {
          path: `/facility/${currentUser?.client.cuid}`,
          icon: "bx bx-droplet",
          label: "facility",
          locked: !hasFeature("facilityWallet"),
          // Hidden when the PM switched the wallet off (the plan still includes it)
          visible: () =>
            !isPortalUser &&
            permissions.canAccess("facility") &&
            !facilitySwitchedOff,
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
          label: "Tenants",
          visible: () => permissions.canAccess("users.tenants"),
        },
        {
          path: `/users/${currentUser?.client.cuid}/vendors`,
          icon: "bx bx-building",
          label: "Vendors",
          visible: () => permissions.canAccess("users.vendors"),
          locked: !hasFeature("vendorManagement"),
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
          label: "account",
          visible: () =>
            permissions.canAccess("settings.client") &&
            !!currentUser?.client.cuid,
        },
        {
          path: `/payments/${currentUser?.client.cuid}`,
          icon: "bx bx-wallet",
          label: "payments",
          tourId: "nav-payments",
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
    // Features the plan doesn't include stay visible but locked for admins, who can
    // upgrade; everyone else doesn't see them
    return section.items.filter(
      (item) =>
        isItemVisible(item.visible) &&
        (!item.locked || (permissions.isAdmin && !isPortalUser))
    );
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
    // Every feature reads as locked until the plan loads; don't draw locks before then
    featuresLoading: entitlementsLoading,
  };
};

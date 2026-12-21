import { parseISO, format } from "date-fns";
import { UserRole } from "@utils/permissions";
import { INotification } from "@interfaces/notification.interface";

/** A notification that may represent several duplicates collapsed into one. */
export interface GroupedNotification extends INotification {
  /** Total number of notifications collapsed into this item (1 when not grouped). */
  count: number;
  /** nuid of every notification in the group — used for bulk mark-as-read / delete. */
  allNuids: string[];
}

/**
 * Within a flat list of notifications, collapses duplicates that share the same
 * type + resource (or title as fallback) into a single GroupedNotification.
 * The lead item is the most-recent one; isRead is true only when all are read.
 */
export const groupDuplicateNotifications = (
  notifications: INotification[]
): GroupedNotification[] => {
  const buckets = new Map<string, INotification[]>();

  notifications.forEach((n) => {
    const resourceKey = n.resourceInfo?.resourceUid ?? n.title;
    const key = `${n.type}::${resourceKey}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(n);
  });

  const result: GroupedNotification[] = [];

  buckets.forEach((group) => {
    const sorted = [...group].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const lead = sorted[0];
    result.push({
      ...lead,
      // Group is unread if any individual notification is unread
      isRead: sorted.every((n) => n.isRead),
      count: sorted.length,
      allNuids: sorted.map((n) => n.nuid),
    });
  });

  // Restore chronological order within the day bucket
  return result.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
};

/**
 * Groups notifications by date, then collapses duplicates within each day bucket.
 */
export const groupNotificationsByDate = (
  notifications: INotification[]
): [string, GroupedNotification[]][] => {
  const groups = new Map<string, INotification[]>();

  notifications.forEach((notification) => {
    const dateKey = format(new Date(notification.createdAt), "yyyy-MM-dd");
    if (!groups.has(dateKey)) groups.set(dateKey, []);
    groups.get(dateKey)!.push(notification);
  });

  return Array.from(groups.entries())
    .sort(
      ([dateA], [dateB]) =>
        parseISO(dateB).getTime() - parseISO(dateA).getTime()
    )
    .map(([dateKey, dayNotifications]) => [
      dateKey,
      groupDuplicateNotifications(dayNotifications),
    ]);
};

/**
 * Get notification icon based on type
 */
export const getNotificationIcon = (type: string) => {
  switch (type) {
    case "system":
      return "bx-cog";
    case "property":
      return "bx-building-house";
    case "user":
      return "bx-user";
    case "maintenance":
      return "bx-wrench";
    case "payment":
      return "bx-credit-card";
    case "alert":
      return "bx-error-circle";
    case "message":
      return "bx-envelope";
    default:
      return "bx-bell";
  }
};

/**
 * Map notification types to filter categories
 */
export const getNotificationCategory = (
  notification: INotification
): string => {
  const { type, metadata } = notification;

  if (metadata?.category) {
    return metadata.category;
  }

  // Default mapping based on type
  switch (type) {
    case "system":
      return "alert";
    case "property":
      return "maintenance";
    case "user":
      return "message";
    default:
      return type;
  }
};

interface UserContext {
  // Unit owners have no numeric role but use the tenant portal
  isTenantPortalUser?: boolean;
  roles?: number[];
  uid?: string;
}

/**
 * Build action URL for notification based on type, resource info, and current user context.
 * Handles role-based portal routing (admin / tenant / vendor).
 */
export const buildNotificationActionUrl = (
  notification: INotification,
  userContext?: UserContext
): string | null => {
  const { cuid, type, metadata, resourceInfo } = notification;
  const roles = userContext?.roles ?? [];
  const uid = userContext?.uid;

  const isTenant =
    roles.includes(UserRole.TENANT) || !!userContext?.isTenantPortalUser;
  const isVendor = roles.includes(UserRole.VENDOR);

  switch (type) {
    case "payment": {
      const pytuid = metadata?.pytuid;
      if (!pytuid || !cuid) return null;
      if (isTenant && uid) return `/tenants/${cuid}/${uid}/payments/${pytuid}`;
      if (isVendor && uid) return `/vendors/${cuid}/${uid}/payments/${pytuid}`;
      return `/payments/${cuid}/${pytuid}`;
    }
    case "maintenance": {
      const mruid = metadata?.mruid ?? resourceInfo?.resourceUid;
      if (!mruid || !cuid) return null;
      if (isTenant && uid)
        return `/tenants/${cuid}/${uid}/service-requests/${mruid}`;
      if (isVendor && uid)
        return `/vendors/${cuid}/${uid}/service-requests/${mruid}`;
      return `/service_requests/${cuid}/${mruid}`;
    }
    case "lease": {
      const luid =
        metadata?.luid ||
        (typeof metadata?.leaseId === "string" ? metadata.leaseId : null);
      if (!luid || !cuid) return null;
      if (isTenant && uid) return `/tenants/${cuid}/${uid}/lease/${luid}`;
      return `/leases/${cuid}/${luid}`;
    }
    case "property": {
      if (!resourceInfo?.resourceUid || !cuid) return null;
      const isPendingApproval =
        notification.title.toLowerCase().includes("approval") ||
        notification.title.toLowerCase().includes("pending") ||
        metadata?.type === "pending_approval";
      const base = `/properties/${cuid}/${resourceInfo.resourceUid}`;
      return isPendingApproval ? `${base}?showChanges=true` : base;
    }
    default:
      return notification.actionUrl || null;
  }
};

export const isSafeActionUrl = (url?: string): url is string =>
  !!url &&
  typeof url === "string" &&
  url.startsWith("/") &&
  !url.includes("[object");

/**
 * Get computed action URL for notification (uses buildNotificationActionUrl or falls back to actionUrl)
 */
export const getNotificationActionUrl = (
  notification: INotification,
  userContext?: UserContext
): string | null => {
  const dynamicUrl = buildNotificationActionUrl(notification, userContext);
  if (dynamicUrl) return dynamicUrl;
  return isSafeActionUrl(notification.actionUrl)
    ? notification.actionUrl
    : null;
};

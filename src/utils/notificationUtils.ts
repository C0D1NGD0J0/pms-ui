import { format } from "date-fns";
import { UserRole } from "@utils/permissions";
import { INotification } from "@interfaces/notification.interface";

/**
 * Groups notifications by date
 */
export const groupNotificationsByDate = (notifications: INotification[]) => {
  const groups = new Map<string, INotification[]>();

  notifications.forEach((notification) => {
    const dateKey = format(new Date(notification.createdAt), "yyyy-MM-dd");
    if (!groups.has(dateKey)) {
      groups.set(dateKey, []);
    }
    groups.get(dateKey)!.push(notification);
  });

  // Sort groups by date (most recent first)
  return Array.from(groups.entries()).sort(
    ([dateA], [dateB]) => new Date(dateB).getTime() - new Date(dateA).getTime()
  );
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
  uid?: string;
  roles?: number[];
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

  const isTenant = roles.includes(UserRole.TENANT);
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
      const luid = metadata?.leaseId;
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

/**
 * Get computed action URL for notification (uses buildNotificationActionUrl or falls back to actionUrl)
 */
export const getNotificationActionUrl = (
  notification: INotification,
  userContext?: UserContext
): string | null => {
  const dynamicUrl = buildNotificationActionUrl(notification, userContext);
  if (dynamicUrl) return dynamicUrl;
  return notification.actionUrl || null;
};

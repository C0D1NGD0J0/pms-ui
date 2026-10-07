/** Categories a user can switch on/off (which ones depends on role — the API decides). */
export const NOTIFICATION_CATEGORIES = [
  "payments",
  "maintenance",
  "leases",
  "propertyUpdates",
  "approvals",
  "guestPasses",
  "announcements",
] as const;

export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export interface INotificationSettings extends Partial<
  Record<NotificationCategory, boolean>
> {
  emailNotifications: boolean;
  inAppNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications?: boolean;
}

/** GET /users/:cuid/notification-preferences */
export interface INotificationSettingsView {
  preferences: INotificationSettings;
  /** The categories this user may change, in display order. */
  categories: NotificationCategory[];
  sms: { phoneVerified: boolean; consented: boolean };
}

export type NotificationSettingsUpdate = Partial<
  Omit<INotificationSettings, "smsNotifications">
>;

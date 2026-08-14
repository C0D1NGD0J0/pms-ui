"use client";

import React, { useEffect } from "react";
import { UseFormReturnType } from "@mantine/form";
import { useNotification } from "@hooks/useNotification";
import { ToggleListItem } from "@components/FormElements";
import { FormSection } from "@components/FormLayout/formSection";
import { TenantFormValues } from "@validations/tenant.validations";

interface NotificationsTabProps {
  tenantForm: UseFormReturnType<TenantFormValues>;
  isPhoneVerified?: boolean;
  smsConsented?: boolean;
  onSMSConsentChange?: (consented: boolean) => void;
}

// Locked categories — always enabled, cannot be toggled off
const LOCKED_ITEMS = [
  {
    key: "maintenance" as const,
    title: "Maintenance & Inspections",
    description:
      "Service requests, inspections, and property maintenance updates. This cannot be disabled.",
    icon: "bx-wrench",
  },
  {
    key: "payments" as const,
    title: "Payments & Billing",
    description:
      "Payment reminders, receipts, and billing updates. This cannot be disabled.",
    icon: "bx-credit-card",
  },
];

// Toggleable categories
const TOGGLEABLE_ITEMS = [
  {
    key: "system" as const,
    title: "System Notifications",
    description: "Be informed about system-level events and changes",
    icon: "bx-cog",
  },
  {
    key: "announcements" as const,
    title: "Announcements",
    description: "Receive property and community announcements",
    icon: "bx-megaphone",
  },
];

export const NotificationsTab: React.FC<NotificationsTabProps> = ({
  tenantForm,
  isPhoneVerified,
  smsConsented,
  onSMSConsentChange,
}) => {
  const { message } = useNotification();
  const notifications = tenantForm.values.notifications;

  // Ensure locked categories are always true in form state,
  // even for accounts created before this enforcement was added.
  useEffect(() => {
    if (notifications?.maintenance === false) {
      tenantForm.setFieldValue("notifications.maintenance" as any, true);
    }
    if (notifications?.payments === false) {
      tenantForm.setFieldValue("notifications.payments" as any, true);
    }
  }, []);

  const handleChannelToggle = (
    key: "emailNotifications" | "inAppNotifications",
    newState: boolean
  ) => {
    const otherKey =
      key === "emailNotifications"
        ? "inAppNotifications"
        : "emailNotifications";
    const otherValue = notifications?.[otherKey] ?? true;

    if (!newState && !otherValue) {
      message.warning(
        "At least one notification channel (email or in-app) must be enabled"
      );
      return;
    }

    tenantForm.setFieldValue(`notifications.${key}` as any, newState);
  };

  return (
    <div className="resource-form">
      <FormSection
        title="Notification Preferences"
        description="Choose which notifications you would like to receive"
      >
        <ToggleListItem
          title="Email Notifications"
          description="Receive important updates and alerts via email"
          icon="bx-envelope"
          initialState={notifications?.emailNotifications ?? true}
          onChange={(newState) =>
            handleChannelToggle("emailNotifications", newState)
          }
          name="notifications.emailNotifications"
        />
        <ToggleListItem
          title="In-App Notifications"
          description="See notifications inside the portal"
          icon="bx-mobile"
          initialState={notifications?.inAppNotifications ?? true}
          onChange={(newState) =>
            handleChannelToggle("inAppNotifications", newState)
          }
          name="notifications.inAppNotifications"
        />

        {LOCKED_ITEMS.map((item) => (
          <ToggleListItem
            key={item.key}
            title={item.title}
            description={item.description}
            icon={item.icon}
            initialState={true}
            onChange={() => {}}
            name={`notifications.${item.key}`}
            disabled
          />
        ))}

        {TOGGLEABLE_ITEMS.map((item) => (
          <ToggleListItem
            key={item.key}
            title={item.title}
            description={item.description}
            icon={item.icon}
            initialState={notifications?.[item.key] ?? false}
            onChange={(newState) =>
              tenantForm.setFieldValue(
                `notifications.${item.key}` as any,
                newState
              )
            }
            name={`notifications.${item.key}`}
          />
        ))}
      </FormSection>

      {isPhoneVerified && (
        <FormSection
          title="SMS Settings"
          description="Manage SMS notifications and phone verification"
        >
          <ToggleListItem
            title="SMS Notifications"
            description="Receive important notifications via SMS"
            icon="bx-message-square-dots"
            initialState={smsConsented || false}
            onChange={(newState) => onSMSConsentChange?.(newState)}
            name="smsConsent"
          />
        </FormSection>
      )}
    </div>
  );
};

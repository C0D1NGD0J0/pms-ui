"use client";

import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { ToggleListItem } from "@components/FormElements";
import { FormSection } from "@components/FormLayout/formSection";
import { TenantFormValues } from "@validations/tenant.validations";

interface NotificationsTabProps {
  tenantForm: UseFormReturnType<TenantFormValues>;
  isPhoneVerified?: boolean;
  smsConsented?: boolean;
  onSMSConsentChange?: (consented: boolean) => void;
}

const NOTIFICATION_ITEMS = [
  {
    key: "emailNotifications" as const,
    title: "Email Notifications",
    description: "Receive important updates and alerts via email",
    icon: "bx-envelope",
  },
  {
    key: "inAppNotifications" as const,
    title: "In-App Notifications",
    description: "See notifications inside the portal",
    icon: "bx-mobile",
  },
  {
    key: "maintenance" as const,
    title: "Maintenance Alerts",
    description: "Get notified about maintenance request updates",
    icon: "bx-wrench",
  },
  {
    key: "payments" as const,
    title: "Payment Alerts",
    description: "Receive reminders and confirmations for rent payments",
    icon: "bx-credit-card",
  },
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
  const notifications = tenantForm.values.notifications;

  return (
    <div className="resource-form">
      <FormSection
        title="Notification Preferences"
        description="Choose which notifications you would like to receive"
      >
        {NOTIFICATION_ITEMS.map((item) => (
          <ToggleListItem
            key={item.key}
            title={item.title}
            description={item.description}
            icon={item.icon}
            initialState={notifications?.[item.key] ?? true}
            onChange={(newState) =>
              tenantForm.setFieldValue(
                `notifications.${item.key}` as any,
                newState
              )
            }
            name={`notifications.${item.key}`}
          />
        ))}
        <ToggleListItem
          title="SMS Notifications"
          description={
            isPhoneVerified
              ? "Receive important notifications via SMS"
              : "Verify your phone number to enable SMS notifications"
          }
          icon="bx-message-square-dots"
          initialState={smsConsented || false}
          onChange={(newState) => onSMSConsentChange?.(newState)}
          name="smsConsent"
          disabled={!isPhoneVerified}
        />
      </FormSection>
    </div>
  );
};

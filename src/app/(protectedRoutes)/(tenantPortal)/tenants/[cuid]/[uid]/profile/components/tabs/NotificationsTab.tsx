"use client";

import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { FormSection } from "@components/FormLayout/formSection";
import { ToggleListItem } from "@components/FormElements";
import { TenantFormValues } from "@validations/tenant.validations";

interface NotificationsTabProps {
  tenantForm: UseFormReturnType<TenantFormValues>;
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
      </FormSection>
    </div>
  );
};

"use client";

import React, { useState } from "react";
import { clientService } from "@services/client";
import { Toggle } from "@components/FormElements";
import { useMutation } from "@tanstack/react-query";
import { IClient } from "@interfaces/client.interface";
import { useNotification } from "@hooks/useNotification";
import { FormSection } from "@components/FormLayout/formSection";

interface TenantFeaturesTabProps {
  clientInfo: IClient;
}

const FEATURE_CONFIG = [
  {
    key: "tenantPortalActive" as const,
    label: "Tenant Portal Access",
    description:
      "When disabled, tenants can view their history but cannot submit requests, make payments, or take any write actions.",
  },
  {
    key: "onlinePayments" as const,
    label: "Online Payments",
    description:
      "Allow tenants to pay charges online. When disabled, tenants must arrange payment outside the portal.",
  },
  {
    key: "maintenanceRequests" as const,
    label: "Maintenance Requests",
    description:
      "Allow tenants to submit maintenance and repair requests through the portal.",
  },
  {
    key: "smsNotifications" as const,
    label: "SMS Notifications",
    description:
      "Send tenants SMS alerts for important events. Requires SMS to be configured on your account.",
  },
  {
    key: "visitorPass" as const,
    label: "Visitor Pass",
    description: "Allow tenants to generate and manage visitor passes.",
  },
] as const;

type FeatureKey = (typeof FEATURE_CONFIG)[number]["key"];

export const TenantFeaturesTab: React.FC<TenantFeaturesTabProps> = ({
  clientInfo,
}) => {
  const { openNotification } = useNotification();

  const defaults = clientInfo.settings.tenantFeatures ?? {
    tenantPortalActive: true,
    onlinePayments: true,
    maintenanceRequests: true,
    smsNotifications: true,
    visitorPass: true,
  };

  const [features, setFeatures] = useState(defaults);

  const { mutate, isPending, variables } = useMutation({
    mutationFn: ({ key, value }: { key: FeatureKey; value: boolean }) =>
      clientService.updateTenantFeatures(clientInfo.cuid, { [key]: value }),
    onSuccess: (_, { key, value }) => {
      setFeatures((prev) => ({ ...prev, [key]: value }));
      openNotification("success", "Setting saved", "Tenant feature updated.");
    },
    onError: () => {
      openNotification("error", "Save failed", "Could not update tenant feature. Please try again.");
    },
  });

  const handleToggle = (key: FeatureKey, newValue: boolean) => {
    mutate({ key, value: newValue });
  };

  return (
    <div className="resource-form">
      <FormSection
        title="Tenant Portal Features"
        description="Control which features are available to your tenants. Changes take effect within 30 minutes as tenant sessions refresh."
      >
        {FEATURE_CONFIG.map(({ key, label, description }) => {
          const isSaving = isPending && variables?.key === key;
          return (
            <div className="toggle-container" key={key}>
              <div className="toggle-label">
                <h4>{label}</h4>
                <p>{description}</p>
              </div>
              <Toggle
                name={`tenantFeatures.${key}`}
                initialState={features[key]}
                onChange={(newState) => handleToggle(key, newState)}
                disabled={isSaving}
              />
            </div>
          );
        })}
      </FormSection>
    </div>
  );
};

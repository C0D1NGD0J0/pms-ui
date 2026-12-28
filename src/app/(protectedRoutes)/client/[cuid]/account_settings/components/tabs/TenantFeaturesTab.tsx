"use client";

import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { clientService } from "@services/client";
import { Toggle } from "@components/FormElements";
import { Button } from "@components/FormElements";
import { CLIENT_QUERY_KEYS } from "@utils/constants";
import { IClient } from "@interfaces/client.interface";
import { useNotification } from "@hooks/useNotification";
import { useFeatureAccess } from "@hooks/useFeatureAccess";
import { FormSection } from "@components/FormLayout/formSection";
import { useUpdateFacilityClientSetting } from "@hooks/useFacility";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import React, { useCallback, useEffect, useState, useRef } from "react";

interface TenantFeaturesTabProps {
  clientInfo: IClient;
  onDirtyChange?: (isDirty: boolean) => void;
  onPendingChange?: (isPending: boolean) => void;
  saveRef?: React.MutableRefObject<(() => Promise<void>) | null>;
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
    key: "inspections" as const,
    label: "Inspections",
    description:
      "Allow tenants to view inspection reports and respond to move-out inspection findings.",
  },
  {
    key: "guestPass" as const,
    label: "Visitor Pass",
    description: "Allow tenants to generate and manage visitor passes.",
  },
] as const;

type FeatureKey = (typeof FEATURE_CONFIG)[number]["key"];
type FeaturesState = Record<FeatureKey, boolean>;

const buildDefaults = (clientInfo: IClient): FeaturesState => ({
  tenantPortalActive:
    clientInfo.settings.tenantFeatures?.tenantPortalActive ?? true,
  onlinePayments: clientInfo.settings.tenantFeatures?.onlinePayments ?? true,
  maintenanceRequests:
    clientInfo.settings.tenantFeatures?.maintenanceRequests ?? true,
  smsNotifications:
    clientInfo.settings.tenantFeatures?.smsNotifications ?? true,
  inspections: clientInfo.settings.tenantFeatures?.inspections ?? true,
  guestPass: clientInfo.settings.tenantFeatures?.guestPass ?? true,
});

export const TenantFeaturesTab: React.FC<TenantFeaturesTabProps> = ({
  clientInfo,
  onDirtyChange,
  onPendingChange,
  saveRef,
}) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const tUpgrade = useTranslations("common.upgrade");

  // Toggles for features the plan may not include: hidden, or locked for admins
  const planAccess: Partial<
    Record<FeatureKey, ReturnType<typeof useFeatureAccess>>
  > = {
    maintenanceRequests: useFeatureAccess("maintenanceRequestService"),
    smsNotifications: useFeatureAccess("smsService"),
    inspections: useFeatureAccess("inspectionService"),
    guestPass: useFeatureAccess("guestPassService"),
  };

  const [savedFeatures, setSavedFeatures] = useState<FeaturesState>(() =>
    buildDefaults(clientInfo)
  );
  const [pendingFeatures, setPendingFeatures] = useState<FeaturesState>(() =>
    buildDefaults(clientInfo)
  );

  // The PM's own facility wallet switch (locked for admins when the plan lacks the wallet)
  const walletAccess = useFeatureAccess("facilityWallet");
  const [savedWalletOn, setSavedWalletOn] = useState(
    clientInfo.settings.facilityWallet?.enabled ?? true
  );
  const [pendingWalletOn, setPendingWalletOn] = useState(savedWalletOn);
  const walletDirty = pendingWalletOn !== savedWalletOn;
  const { mutateAsync: saveWalletSetting, isPending: isSavingWallet } =
    useUpdateFacilityClientSetting(clientInfo.cuid);

  const featuresDirty = (Object.keys(pendingFeatures) as FeatureKey[]).some(
    (k) => pendingFeatures[k] !== savedFeatures[k]
  );
  const isDirty = featuresDirty || walletDirty;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const { mutateAsync, isPending: isSavingFeatures } = useMutation({
    mutationFn: (features: FeaturesState) =>
      clientService.updateTenantFeatures(clientInfo.cuid, features),
    onSuccess: (_data, variables) => {
      setSavedFeatures(variables);
      queryClient.invalidateQueries({
        queryKey: CLIENT_QUERY_KEYS.getClientBycuid(clientInfo.cuid),
      });
      openNotification(
        "success",
        "Settings saved",
        "Tenant portal features updated."
      );
    },
    onError: () => {
      openNotification(
        "error",
        "Save failed",
        "Could not update tenant features. Please try again."
      );
    },
  });

  const isPending = isSavingFeatures || isSavingWallet;

  useEffect(() => {
    onPendingChange?.(isPending);
  }, [isPending, onPendingChange]);

  const handleSave = useCallback(async () => {
    if (featuresDirty) await mutateAsync(pendingFeatures);
    if (walletDirty) {
      // Refused while any wallet still has a balance; the server's message is shown
      await saveWalletSetting(pendingWalletOn)
        .then(() => setSavedWalletOn(pendingWalletOn))
        .catch(() => undefined);
    }
  }, [
    featuresDirty,
    mutateAsync,
    pendingFeatures,
    walletDirty,
    saveWalletSetting,
    pendingWalletOn,
  ]);

  const handleCancel = () => {
    setPendingFeatures(savedFeatures);
    setPendingWalletOn(savedWalletOn);
  };

  const handleToggle = (key: FeatureKey, newValue: boolean) => {
    setPendingFeatures((prev) => ({ ...prev, [key]: newValue }));
  };

  // Expose save handler to parent for the top save button
  const handleSaveRef = useRef(handleSave);
  handleSaveRef.current = handleSave;

  useEffect(() => {
    if (saveRef) {
      saveRef.current = () => handleSaveRef.current();
    }
    return () => {
      if (saveRef) saveRef.current = null;
    };
  }, [saveRef]);

  const renderUpgradeHint = (promptUpgrade: () => void) => (
    <Button
      className="btn-text"
      onClick={promptUpgrade}
      label={tUpgrade("unlockHint")}
      icon={<Icon name="bx-lock-alt" />}
      iconPosition="right"
    />
  );

  return (
    <div className="resource-form">
      {isDirty && (
        <div className="tenant-features-unsaved-banner">
          <Icon name="bx-info-circle" />
          <span>
            You have unsaved changes — save to apply them to your tenants.
          </span>
        </div>
      )}

      <FormSection
        title="Tenant Portal Features"
        description="Control which features are available to your tenants. Changes take effect within 30 minutes as tenant sessions refresh."
      >
        {FEATURE_CONFIG.map(({ key, label, description }) => {
          const access = planAccess[key];
          if (access && !access.visible) return null;
          const isLocked = !!access?.locked;

          return (
            <div className="toggle-container" key={key}>
              <div className="toggle-label">
                <h4>{label}</h4>
                <p>{description}</p>
                {isLocked && renderUpgradeHint(access.promptUpgrade)}
              </div>
              <Toggle
                name={`tenantFeatures.${key}`}
                initialState={isLocked ? false : pendingFeatures[key]}
                onChange={(newState) => handleToggle(key, newState)}
                disabled={isPending || isLocked}
              />
            </div>
          );
        })}
      </FormSection>

      {walletAccess.visible && (
        <FormSection
          title="Facility Wallet"
          description="Facility wallets for cleaning, security, water and other building services."
        >
          <div className="toggle-container">
            <div className="toggle-label">
              <h4>Facility Wallet</h4>
              <p>
                When off, facility billing stops and its pages are hidden. It
                can only be switched off once every wallet is settled or
                adjusted to zero.
              </p>
              {walletAccess.locked &&
                renderUpgradeHint(walletAccess.promptUpgrade)}
            </div>
            <Toggle
              name="facilityWallet.enabled"
              initialState={walletAccess.locked ? false : pendingWalletOn}
              onChange={setPendingWalletOn}
              disabled={isPending || walletAccess.locked}
            />
          </div>
        </FormSection>
      )}

      <div className="btn-group">
        <Button
          label="Cancel"
          onClick={handleCancel}
          className="btn-outline"
          icon={<Icon name="bx-x" />}
          disabled={isPending || !isDirty}
        />
        <Button
          label={isPending ? "Saving..." : isDirty ? "Save Changes" : "Save"}
          onClick={() => void handleSave()}
          className="btn-primary"
          icon={
            isPending ? (
              <Icon name="bx-loader-alt" spin />
            ) : (
              <Icon name="bx-save" />
            )
          }
          disabled={isPending || !isDirty}
        />
      </div>
    </div>
  );
};

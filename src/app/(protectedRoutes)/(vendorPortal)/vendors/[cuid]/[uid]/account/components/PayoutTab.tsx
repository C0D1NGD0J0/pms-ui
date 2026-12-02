"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { ListItem } from "@components/ListItem/ListItem";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import { usePayoutAccount } from "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/usePayoutBankAccount";
import { PayoutBankAccountSection } from "@app/(protectedRoutes)/client/[cuid]/account_settings/components/PayoutBankAccountSection";

import { PayoutSetupModal } from "../../dashboard/components/PayoutSetupModal";
import { useVendorPayoutActions } from "../../dashboard/hooks/useVendorPayoutActions";

interface PayoutTabProps {
  cuid: string;
  vuid: string;
  uid: string;
}

export const PayoutTab: React.FC<PayoutTabProps> = ({ cuid, vuid, uid }) => {
  const { user } = useAuth();
  const {
    initiateOnboarding,
    isInitiating,
    openDashboard,
    isDashboardLoading,
  } = useVendorPayoutActions({ cuid, vuid, uid });
  // Nigerian clients pay vendors by bank transfer: the vendor adds a bank account, not Stripe
  const bankPayout = usePayoutAccount(cuid, true, vuid);

  const payoutAccount = user?.vendorInfo?.payoutAccount;
  const isSetup = payoutAccount?.isSetup ?? false;
  const payoutsEnabled = payoutAccount?.payoutsEnabled ?? false;
  const chargesEnabled = payoutAccount?.chargesEnabled ?? false;
  const isFullyActive = payoutsEnabled && chargesEnabled;

  const [showSetupModal, setShowSetupModal] = useState(false);

  if (bankPayout.isLoading) {
    return <Loading description="Loading payout account..." />;
  }

  if (bankPayout.provider === "paystack") {
    return (
      <PanelsWrapper>
        <Panel>
          <PanelHeader header={{ title: "Payout Account" }} />
          <PanelContent>
            <PayoutBankAccountSection
              cuid={cuid}
              vuid={vuid}
              account={bankPayout.account}
            />
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    );
  }

  if (!isSetup) {
    return (
      <>
        <PanelsWrapper>
          <Panel>
            <PanelHeader header={{ title: "Payout Account" }} />
            <PanelContent>
              <div className="empty-state">
                <div className="empty-state__icon">
                  <Icon name="bx-credit-card" />
                </div>
                <p className="empty-state__title">Payouts Not Set Up</p>
                <p className="empty-state__description">
                  Set up your payout account to receive payments for completed
                  jobs. You will be redirected to our payment provider to verify
                  your identity and banking details.
                </p>
                <div className="empty-state__action">
                  <Button
                    label="Set Up Payouts"
                    className="btn btn-primary"
                    icon={<Icon name="bx-credit-card" />}
                    onClick={() => setShowSetupModal(true)}
                  />
                </div>
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>

        <PayoutSetupModal
          isOpen={showSetupModal}
          isInitiating={isInitiating}
          onClose={() => setShowSetupModal(false)}
          onSetup={initiateOnboarding}
        />
      </>
    );
  }

  return (
    <div className="vendor-overview">
      <CardGrid cols={3}>
        <Card
          label="Account Status"
          value={isFullyActive ? "Active" : "Pending Activation"}
          color={isFullyActive ? "success" : "warning"}
          icon={
            <i
              className={`bx ${isFullyActive ? "bx-check-circle" : "bx-time-five"}`}
            />
          }
          trend={
            isFullyActive
              ? { value: "Verified", direction: "up" }
              : { value: "Under review", direction: "neutral" }
          }
        />
        <Card
          label="Payouts Enabled"
          value={payoutsEnabled ? "Yes" : "Pending"}
          color={payoutsEnabled ? "success" : "warning"}
          icon={<Icon name="bx-transfer" />}
        />
        <Card
          label="Charges Enabled"
          value={chargesEnabled ? "Yes" : "Pending"}
          color={chargesEnabled ? "success" : "warning"}
          icon={<Icon name="bx-credit-card-front" />}
        />
      </CardGrid>

      {!isFullyActive && (
        <PanelsWrapper>
          <Panel>
            <PanelContent>
              <div className="info-banner info-banner--warning">
                <Icon name="bx-info-circle" />
                <p>
                  Your account details have been submitted and are under review
                  by Stripe. Payouts will be enabled once verification is
                  complete. This typically takes a few minutes to a few hours.
                </p>
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      )}

      <PanelsWrapper>
        <Panel>
          <PanelHeader
            headerTitleComponent={
              <div className="mr-panel-header-row">
                <h4>Manage Payouts</h4>
                <Button
                  label={isDashboardLoading ? "Opening..." : "Manage in Stripe"}
                  className="btn btn-primary btn-sm"
                  icon={<Icon name="bx-link-external" />}
                  onClick={() => openDashboard()}
                  disabled={isDashboardLoading || !isFullyActive}
                  loading={isDashboardLoading}
                />
              </div>
            }
          />
          <PanelContent>
            <div className="info-list">
              <ListItem
                variant="info"
                icon="bx-history"
                title="Payout History"
                subtitle="View past payouts and upcoming transfers"
              />
              <ListItem
                variant="info"
                icon="bx-bank"
                title="Banking Details"
                subtitle="Update your bank account for receiving payments"
              />
              <ListItem
                variant="info"
                icon="bx-cog"
                title="Account Settings"
                subtitle="Manage tax information and account preferences"
              />
            </div>
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    </div>
  );
};

PayoutTab.displayName = "PayoutTab";

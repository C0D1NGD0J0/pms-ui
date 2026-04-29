"use client";

import React, { useState } from "react";
import { useAuth } from "@store/auth.store";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { ListItem } from "@components/ListItem/ListItem";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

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

  const payoutAccount = user?.vendorInfo?.payoutAccount;
  const isSetup = payoutAccount?.isSetup ?? false;

  const [showSetupModal, setShowSetupModal] = useState(false);

  if (!isSetup) {
    return (
      <>
        <PanelsWrapper>
          <Panel>
            <PanelHeader header={{ title: "Payout Account" }} />
            <PanelContent>
              <div className="empty-state">
                <div className="empty-state__icon">
                  <i className="bx bx-credit-card" />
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
                    icon={<i className="bx bx-credit-card" />}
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
          value="Verified"
          color="success"
          icon={<i className="bx bx-check-circle" />}
          trend={{ value: "Active", direction: "up" }}
        />
        <Card
          label="Payouts Enabled"
          value={payoutAccount?.payoutsEnabled ? "Yes" : "No"}
          color={payoutAccount?.payoutsEnabled ? "success" : "warning"}
          icon={<i className="bx bx-transfer" />}
        />
        <Card
          label="Charges Enabled"
          value={payoutAccount?.chargesEnabled ? "Yes" : "No"}
          color={payoutAccount?.chargesEnabled ? "success" : "warning"}
          icon={<i className="bx bx-credit-card-front" />}
        />
      </CardGrid>

      <PanelsWrapper>
        <Panel>
          <PanelHeader
            headerTitleComponent={
              <div className="mr-panel-header-row">
                <h4>Manage Payouts</h4>
                <Button
                  label={isDashboardLoading ? "Opening..." : "Manage in Stripe"}
                  className="btn btn-primary btn-sm"
                  icon={<i className="bx bx-link-external" />}
                  onClick={() => openDashboard()}
                  disabled={isDashboardLoading}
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

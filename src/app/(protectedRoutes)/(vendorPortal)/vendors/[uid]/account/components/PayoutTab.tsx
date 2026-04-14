"use client";

import React, { useState } from "react";
import { useAuth } from "@store/auth.store";
import { CardGrid, Card } from "@components/Cards";
import { vendorService } from "@services/vendors";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useNotification } from "@hooks/useNotification";
import { PanelsWrapper, Panel, PanelHeader, PanelContent } from "@components/Panel";

import { PayoutSetupModal } from "../../components/PayoutSetupModal";

interface PayoutTabProps {
  cuid: string;
  vuid: string;
  uid: string;
}

export const PayoutTab: React.FC<PayoutTabProps> = ({ cuid, vuid, uid }) => {
  const { user } = useAuth();
  const { refreshUser } = useCurrentUser();
  const { openNotification } = useNotification();

  const payoutAccount = user?.vendorInfo?.payoutAccount;
  const isSetup = payoutAccount?.isSetup ?? false;

  const [showSetupModal, setShowSetupModal] = useState(false);
  const [isInitiating, setIsInitiating] = useState(false);
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);

  const initiateAndRedirect = async () => {
    if (!cuid || !vuid) return;
    setIsInitiating(true);
    try {
      await vendorService.initiatePayoutOnboarding(cuid, vuid);

      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const returnUrl = `${origin}/vendors/${uid}/payout-setup?status=return`;
      const refreshUrl = `${origin}/vendors/${uid}/payout-setup?status=refresh`;

      const linkRes = await vendorService.getPayoutOnboardingLink(
        cuid,
        vuid,
        returnUrl,
        refreshUrl
      );

      if (linkRes.data?.url) {
        window.location.href = linkRes.data.url;
      } else {
        setIsInitiating(false);
        openNotification(
          "error",
          "Setup failed",
          "Failed to generate onboarding link. Please try again."
        );
      }
    } catch {
      setIsInitiating(false);
      openNotification(
        "error",
        "Setup failed",
        "Something went wrong. Please try again."
      );
    }
  };

  const openStripeDashboard = async () => {
    if (!cuid || !vuid) return;
    setIsDashboardLoading(true);
    try {
      const res = await vendorService.getPayoutDashboardLink(cuid, vuid);
      if (res.data?.url) {
        window.open(res.data.url, "_blank");
      } else {
        openNotification(
          "error",
          "Dashboard unavailable",
          "Could not open the Stripe dashboard. Please try again."
        );
      }
    } catch {
      openNotification(
        "error",
        "Dashboard unavailable",
        "Something went wrong. Please try again."
      );
    } finally {
      setIsDashboardLoading(false);
    }
  };

  if (!isSetup) {
    return (
      <>
        <PanelsWrapper>
          <Panel>
            <PanelHeader header={{ title: "Payout Account" }} />
            <PanelContent>
              <div className="detail-empty-state">
                <i className="bx bx-credit-card"></i>
                <h3>Payouts Not Set Up</h3>
                <p>
                  Set up your payout account to receive payments for completed
                  jobs. You will be redirected to our payment provider to
                  verify your identity and banking details.
                </p>
                <button
                  className="btn btn-primary"
                  onClick={() => setShowSetupModal(true)}
                >
                  <i className="bx bx-credit-card" />
                  Set Up Payouts
                </button>
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>

        <PayoutSetupModal
          isOpen={showSetupModal}
          isInitiating={isInitiating}
          onClose={() => setShowSetupModal(false)}
          onSetup={initiateAndRedirect}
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
          <PanelHeader header={{ title: "Manage Payouts" }} />
          <PanelContent>
            <p style={{ marginBottom: "1rem", color: "var(--text-secondary)" }}>
              View your payout history, update your banking details, and manage
              your account settings directly in the Stripe dashboard.
            </p>
            <button
              className="btn btn-primary"
              onClick={openStripeDashboard}
              disabled={isDashboardLoading}
            >
              <i className="bx bx-link-external" />
              {isDashboardLoading ? "Opening..." : "Manage in Stripe"}
            </button>
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    </div>
  );
};

PayoutTab.displayName = "PayoutTab";

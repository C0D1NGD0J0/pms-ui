"use client";

import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import React, { useState, useMemo } from "react";
import { KvRow } from "@components/SettingsLayout";
import { IClient } from "@interfaces/client.interface";
import { formatCurrency } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { subscriptionService } from "@services/subscription";
import { FormSection } from "@components/FormLayout/formSection";
import { useEntitlementsUsage } from "@hooks/useEntitlementsUsage";
import { useManageSeats } from "@subscription/hooks/useManageSeats";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { Checkbox, Button, Select, Modal } from "@components/FormElements";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { useCancelSubscription } from "@subscription/hooks/useCancelSubscription";
import { useGetSubscriptionPlans } from "@app/(auth)/register/hook/queries/useGetSubscriptionPlans";
import {
  useInitSubscriptionPayment,
  useSubscriptionSync,
} from "@subscription/hooks/useInitSubscriptionPayment";

import {
  UsageOverviewSection,
  ClosureStatusSection,
  ClosureConfirmModal,
  BillingDetailsCard,
  PaymentMethodCard,
  DangerZoneSection,
  PlanFeaturesCard,
  PlanHeroSection,
  QuickActionsBar,
  StatusBanner,
  InvoicesCard,
} from "./subscription";

interface SubscriptionTabProps {
  clientInfo: IClient;
  currentProperties?: number;
  currentSeats?: number;
}

export const SubscriptionTab: React.FC<SubscriptionTabProps> = ({
  clientInfo,
  currentProperties = 0,
  currentSeats = 0,
}) => {
  const { isSuperAdmin } = useUnifiedPermissions();
  const { data: plansData, isLoading: isLoadingPlans } =
    useGetSubscriptionPlans();
  const { initPayment, isLoading: isInitializingPayment } =
    useInitSubscriptionPayment();
  const { cancelSubscription, isLoading: isCancelingSubscription } =
    useCancelSubscription();
  const { syncFromStripe } = useSubscriptionSync();
  const { data: usageData } = useEntitlementsUsage(clientInfo.cuid);
  const { mutate: manageSeats, isPending: isManagingSeats } = useManageSeats();
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  const subscription = clientInfo.subscription;
  const currentPlanName = subscription?.planName || "professional";
  const [selectedPlan, setSelectedPlan] = useState(currentPlanName);
  const [isAnnualBilling, setIsAnnualBilling] = useState(
    subscription?.billingInterval === "annual"
  );
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showClosureModal, setShowClosureModal] = useState(false);
  const [seatsToAdd, setSeatsToAdd] = useState(1);
  const [showManageSeatsModal, setShowManageSeatsModal] = useState(false);
  const [seatAction, setSeatAction] = useState<"purchase" | "remove">(
    "purchase"
  );

  // Account closure
  const { data: closureStatusData } = useQuery({
    queryKey: ["closureStatus", clientInfo.cuid],
    queryFn: () => subscriptionService.getClosureStatus(clientInfo.cuid),
    enabled: isSuperAdmin,
    staleTime: 30_000,
  });

  const closureMutation = useMutation({
    mutationFn: (reason?: string) =>
      subscriptionService.closeAccount(clientInfo.cuid, reason),
    onSuccess: (response: any) => {
      openNotification(
        "success",
        "Account Closed",
        response?.message || "Your account has been closed."
      );
      setShowClosureModal(false);
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      queryClient.invalidateQueries({ queryKey: ["clientInfo"] });
      queryClient.invalidateQueries({
        queryKey: ["closureStatus", clientInfo.cuid],
      });
    },
    onError: (error: any) => {
      handleMutationError(error, "Failed to close account");
    },
  });

  const PLAN_ICONS: Record<string, string> = {
    essential: "bx-user",
    growth: "bx-rocket",
    portfolio: "bx-crown",
    enterprise: "bx-buildings",
  };

  const currentPlan = plansData?.find(
    (p: any) => p.planName === subscription?.planName
  );
  const selectedPlanData = plansData?.find(
    (p: any) => p.planName === selectedPlan
  );

  const planOptions = useMemo(
    () =>
      plansData?.map((plan: any) => ({
        value: plan.planName,
        label: `${plan.name} - ${plan.pricing.monthly.displayPrice}/month`,
      })) || [],
    [plansData]
  );

  const seatInfo = (usageData as any)?.seatInfo;

  const seatDetails = useMemo(() => {
    if (!currentPlan || !subscription || !seatInfo) return null;

    const includedSeats = seatInfo.includedSeats;
    const additionalSeats = seatInfo.additionalSeats;
    const currentSeats = subscription.currentSeats;
    const totalAllowed = seatInfo.totalAllowed;
    const available = totalAllowed - currentSeats;
    const pricePerSeatCents = seatInfo.additionalSeatPriceCents;
    const maxAdditionalSeats = seatInfo.maxAdditionalSeats;
    const availableForPurchase = seatInfo.availableForPurchase;
    const canPurchaseMore =
      availableForPurchase > 0 && subscription.planName !== "essential";

    const isOverLimit = currentSeats > totalAllowed;
    const seatsOverLimit = isOverLimit ? currentSeats - totalAllowed : 0;

    const maxCanRemove = isOverLimit
      ? 0
      : Math.min(additionalSeats, totalAllowed - currentSeats);

    const canRemoveSeats = maxCanRemove > 0;

    return {
      includedSeats,
      additionalSeats,
      currentSeats,
      totalAllowed,
      available,
      pricePerSeatCents,
      pricePerSeat: pricePerSeatCents / 100,
      maxAdditionalSeats,
      canPurchaseMore,
      availableForPurchase,
      canRemoveSeats,
      maxCanRemove,
      isOverLimit,
      seatsOverLimit,
      usagePercentage: (currentSeats / totalAllowed) * 100,
      currentMonthlyCost:
        ((seatInfo?.additionalSeatPriceCents || 0) * additionalSeats) / 100,
    };
  }, [currentPlan, subscription, seatInfo]);

  const currentPlanDetails = selectedPlanData
    ? {
        name: selectedPlanData.name,
        icon: PLAN_ICONS[selectedPlanData.planName] || "bx-briefcase",
        monthlyPrice: selectedPlanData.pricing.monthly.displayPrice,
        annualPrice: selectedPlanData.pricing.annual.displayPrice,
        monthlyPriceId: selectedPlanData.pricing.monthly.priceId,
        annualPriceId: selectedPlanData.pricing.annual.priceId,
        monthlyLookupKey: selectedPlanData.pricing.monthly.lookUpKey,
        annualLookupKey: selectedPlanData.pricing.annual.lookUpKey,
        features: [
          ...selectedPlanData.featureList.map((feature: any) => ({
            icon: "bx-check",
            text: feature,
            included: true,
          })),
          ...(selectedPlanData.disabledFeatures || []).map((feature: any) => ({
            icon: "bx-x",
            text: feature,
            included: false,
          })),
        ],
      }
    : null;

  const handlePaymentInit = () => {
    if (!currentPlanDetails) return;

    const billingInterval = isAnnualBilling ? "annual" : "monthly";
    const priceId = isAnnualBilling
      ? currentPlanDetails.annualPriceId
      : currentPlanDetails.monthlyPriceId;
    const lookupKey = isAnnualBilling
      ? currentPlanDetails.annualLookupKey
      : currentPlanDetails.monthlyLookupKey;

    initPayment({
      cuid: clientInfo.cuid,
      priceId,
      lookupKey,
      billingInterval,
    });
  };

  const handlePurchaseSeatsClick = () => {
    setSeatAction("purchase");
    setSeatsToAdd(1);
    setShowManageSeatsModal(true);
  };

  const handleConfirmManageSeats = () => {
    const seatDelta = seatAction === "purchase" ? seatsToAdd : -seatsToAdd;

    manageSeats(
      { cuid: clientInfo.cuid, seatDelta },
      {
        onSuccess: () => {
          setShowManageSeatsModal(false);
          setSeatsToAdd(1);
        },
      }
    );
  };

  // All values in cents — totalMonthlyPrice and pricePerSeatCents are both stored in cents
  const seatCostBreakdown = useMemo(() => {
    if (!seatDetails)
      return { costChange: 0, newMonthly: 0, currentMonthly: 0 };

    const currentMonthly = subscription?.totalMonthlyPrice || 0;
    const costChange = seatsToAdd * seatDetails.pricePerSeatCents;
    const newMonthly =
      seatAction === "purchase"
        ? currentMonthly + costChange
        : currentMonthly - costChange;

    return { costChange, newMonthly, currentMonthly };
  }, [subscription?.totalMonthlyPrice, seatDetails, seatsToAdd, seatAction]);

  const handleCancelClick = () => {
    setShowCancelModal(true);
  };

  const handleConfirmCancel = () => {
    cancelSubscription(clientInfo.cuid);
    setShowCancelModal(false);
  };

  // --- Guard returns ---

  if (isLoadingPlans) {
    return (
      <div className="resource-form">
        <FormSection
          title="Subscription & Billing"
          description="Loading subscription plans..."
        >
          <Loading description="Loading subscription plans..." />
        </FormSection>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="resource-form">
        <FormSection
          title="Subscription Overview"
          description="Your current subscription plan"
        >
          <div className="plan-card__empty">
            <Icon
              name="bx-lock-alt"
              size="3rem"
              style={{ marginBottom: "1rem" }}
            />
            <h4 style={{ marginBottom: "0.5rem" }}>Access Restricted</h4>
            <p style={{ margin: 0 }}>
              Only account owners can manage subscription and billing details.
            </p>
          </div>
        </FormSection>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="resource-form">
        <FormSection
          title="Subscription Overview"
          description="Your current subscription plan"
        >
          <div className="plan-card__empty">
            <Icon
              name="bx-credit-card"
              size="3rem"
              style={{ marginBottom: "1rem" }}
            />
            <h4 style={{ marginBottom: "0.5rem" }}>No Active Subscription</h4>
            <p style={{ marginBottom: "1.5rem" }}>
              Set up a subscription to access all premium features.
            </p>
            <Button
              label="Subscribe Now"
              className="btn-primary"
              icon={<Icon name="bx-rocket" />}
              onClick={() =>
                (window.location.href = "/subscription/onboarding")
              }
            />
          </div>
        </FormSection>
      </div>
    );
  }

  if (!currentPlan || !currentPlanDetails) {
    return (
      <div className="resource-form">
        <FormSection
          title="Subscription & Billing"
          description="Unable to load subscription details"
        >
          <div className="plan-card__empty">
            <Icon
              name="bx-error"
              size="3rem"
              color="var(--danger-color)"
              style={{ marginBottom: "1rem" }}
            />
            <h4 style={{ marginBottom: "0.5rem" }}>Plan Not Found</h4>
            <p style={{ margin: 0 }}>
              Unable to load subscription plan details. Please contact support.
            </p>
          </div>
        </FormSection>
      </div>
    );
  }

  // --- Computed data for section components ---

  const subscriptionData = {
    currentPlan:
      subscription.planName.charAt(0).toUpperCase() +
      subscription.planName.slice(1),
    status:
      subscription.status.charAt(0).toUpperCase() +
      subscription.status.slice(1),
    renewalDate: subscription.nextBillingDate
      ? new Date(subscription.nextBillingDate).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : "N/A",
    paymentMethod: subscription.paymentMethod
      ? {
          brand: subscription.paymentMethod.brand || "Card",
          last4: subscription.paymentMethod.last4 || "----",
        }
      : null,
  };

  const billingHistory = subscription?.billingHistory?.slice(0, 5) || [];

  const scrollToChangePlan = () => {
    document
      .getElementById("change-plan-section")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const quickActions = [
    {
      label: "Manage Seats",
      icon: "bx-user-plus",
      onClick: handlePurchaseSeatsClick,
    },
  ];

  const baseCostCents = isAnnualBilling
    ? currentPlan.pricing.annual.priceInCents
    : currentPlan.pricing.monthly.priceInCents;
  const extraSeatsCostCents = seatDetails
    ? seatDetails.additionalSeats * seatDetails.pricePerSeatCents
    : 0;
  return (
    <>
      <StatusBanner
        status={subscription.status}
        planName={subscriptionData.currentPlan}
        expiredDate={
          subscription.canceledAt
            ? new Date(subscription.canceledAt).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })
            : undefined
        }
        onReactivate={handlePaymentInit}
      />

      {closureStatusData?.isClosed && (
        <ClosureStatusSection data={closureStatusData} />
      )}

      <PlanHeroSection
        planName={subscriptionData.currentPlan}
        planIcon={PLAN_ICONS[subscription.planName] || "bx-briefcase"}
        description={selectedPlanData?.description || ""}
        price={
          isAnnualBilling
            ? currentPlanDetails.annualPrice
            : currentPlanDetails.monthlyPrice
        }
        billingInterval={subscription.billingInterval}
      />

      <QuickActionsBar actions={quickActions} />

      <UsageOverviewSection
        properties={{
          used: currentProperties,
          limit: currentPlan.limits.maxProperties || 0,
        }}
        units={{
          used: (usageData as any)?.usage?.units ?? subscription.currentUnits,
          limit: currentPlan.limits.maxUnits || 0,
        }}
        seats={{
          used: currentSeats,
          limit:
            seatDetails?.totalAllowed ||
            currentPlan.seatPricing.includedSeats ||
            0,
          included:
            seatDetails?.includedSeats ||
            currentPlan.seatPricing.includedSeats ||
            0,
          purchased: seatDetails?.additionalSeats || 0,
        }}
        onPurchaseSeats={handlePurchaseSeatsClick}
      />

      <div className="section">
        <div className="section__header">
          <div>
            <h3 className="section__title">
              <Icon name="bx-detail" /> Plan & Billing
            </h3>
            <p className="section__subtitle">
              Your plan features and billing breakdown
            </p>
          </div>
        </div>
        <div className="cards-grid cards-grid--2">
          <PlanFeaturesCard
            features={currentPlanDetails.features}
            planName={subscriptionData.currentPlan}
            isCurrent={selectedPlan === currentPlanName}
            onChangePlan={scrollToChangePlan}
          />
          <BillingDetailsCard
            status={subscription.status}
            billingCycle={
              subscription.billingInterval === "annual" ? "Annual" : "Monthly"
            }
            nextBillingDate={
              subscription.nextBillingDate
                ? new Date(subscription.nextBillingDate).toLocaleDateString(
                    "en-US",
                    {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    }
                  )
                : null
            }
            baseCost={formatCurrency(baseCostCents, "USD")}
            extraSeatsCost={formatCurrency(extraSeatsCostCents, "USD")}
            extraSeatsCount={seatDetails?.additionalSeats || 0}
            totalMonthly={formatCurrency(
              subscription.totalMonthlyPrice || 0,
              "USD"
            )}
            onSync={() => syncFromStripe(clientInfo.cuid)}
          />
        </div>
      </div>

      {/* Change Plan Section */}
      <div className="section" id="change-plan-section">
        <div className="section__header">
          <div>
            <h3 className="section__title">
              <Icon name="bx-transfer" /> Change Plan
            </h3>
            <p className="section__subtitle">
              Switch to a different plan or adjust billing cycle
            </p>
          </div>
        </div>
        <div className="settings-card">
          <div className="settings-card__body">
            <div className="settings-card__body">
              <label className="form-label">SELECT PLAN</label>
              <Select
                id="plan-select"
                name="plan"
                options={planOptions}
                value={selectedPlan}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                  setSelectedPlan(e.target.value)
                }
              />
            </div>

            <div className="kv-row" style={{ marginTop: "1rem" }}>
              <span className="label">Plan Cost</span>
              <span className="value">
                {isAnnualBilling
                  ? currentPlanDetails.annualPrice
                  : currentPlanDetails.monthlyPrice}
                /{isAnnualBilling ? "year" : "month"}
              </span>
            </div>

            {selectedPlan !== currentPlanName && (
              <div style={{ marginTop: "1rem" }}>
                <Checkbox
                  id="annual-billing"
                  name="annualBilling"
                  checked={isAnnualBilling}
                  onChange={(e) => setIsAnnualBilling(e.target.checked)}
                  label={
                    <span className="checkbox-text">
                      <Icon name="bx-calendar-check" size="1rem" />
                      Annual Billing (Save 20%)
                    </span>
                  }
                />
                {isAnnualBilling && (
                  <p className="billing-savings-note">
                    Billed annually at a discounted rate
                  </p>
                )}
              </div>
            )}

            {selectedPlan === currentPlanName && (
              <div className="kv-row" style={{ marginTop: "1rem" }}>
                <span className="label">Next Billing Date</span>
                <span className="value">
                  {subscriptionData.renewalDate}
                  <Icon
                    name="bx-refresh"
                    style={{ cursor: "pointer", marginLeft: "0.5rem" }}
                    onClick={() => syncFromStripe(clientInfo.cuid)}
                  />
                </span>
              </div>
            )}
          </div>
          <div className="settings-card__footer">
            {subscription.status === "inactive" && (
              <Button
                label="Reactivate Subscription"
                className="btn-primary"
                loading={isInitializingPayment}
                icon={<Icon name="bx-refresh" />}
                onClick={handlePaymentInit}
              />
            )}

            {subscription.status !== "inactive" &&
              subscription.status !== "pending_payment" && (
                <Button
                  label={
                    isCancelingSubscription ? "Canceling..." : "Cancel Plan"
                  }
                  className="btn-outline btn-danger btn-sm"
                  onClick={handleCancelClick}
                  disabled={isCancelingSubscription}
                  icon={<Icon name="bx-error" />}
                />
              )}

            {subscription.status !== "inactive" &&
              (selectedPlan !== currentPlanName ||
                subscription.status === "pending_payment") && (
                <Button
                  label={
                    subscription.status === "pending_payment"
                      ? "Initialize Payment"
                      : `Switch to ${currentPlanDetails.name}`
                  }
                  className="btn-primary"
                  loading={isInitializingPayment}
                  icon={
                    <Icon
                      name={
                        subscription.status === "pending_payment"
                          ? "bx-wallet"
                          : "bx-transfer-alt"
                      }
                    />
                  }
                  onClick={handlePaymentInit}
                />
              )}
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section__header">
          <div>
            <h3 className="section__title">
              <Icon name="bx-wallet" /> Payment & Invoices
            </h3>
            <p className="section__subtitle">
              Your payment method and billing history
            </p>
          </div>
        </div>
        <div className="cards-grid cards-grid--2">
          <PaymentMethodCard
            brand={subscriptionData.paymentMethod?.brand}
            last4={subscriptionData.paymentMethod?.last4}
            onUpdate={handlePaymentInit}
            onRemove={() => {}}
          />
          <InvoicesCard invoices={billingHistory} currency="USD" />
        </div>
      </div>

      <DangerZoneSection
        onCloseAccount={() => setShowClosureModal(true)}
        isAccountClosed={closureStatusData?.isClosed}
      />

      {/* Account Closure Modal */}
      <ClosureConfirmModal
        isOpen={showClosureModal}
        cuid={clientInfo.cuid}
        onClose={() => setShowClosureModal(false)}
        onConfirm={(reason) => closureMutation.mutate(reason)}
        isLoading={closureMutation.isPending}
        companyName={
          clientInfo.displayName ||
          clientInfo.companyProfile?.tradingName ||
          "your company"
        }
      />

      {/* Cancel Subscription Modal */}
      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel Subscription"
      >
        <div className="settings-card__body" style={{ textAlign: "center" }}>
          <Icon
            name="bx-error-circle"
            size="4rem"
            color="var(--danger-color)"
            style={{ marginBottom: "1rem" }}
          />
          <h3 style={{ marginBottom: "1rem", color: "var(--danger-color)" }}>
            Are you sure you want to cancel?
          </h3>
          <p style={{ lineHeight: "1.6" }}>
            Your account will remain active until the end of your current
            billing cycle on <strong>{subscriptionData.renewalDate}</strong>.
            After that, you&apos;ll lose access to all premium features.
          </p>
        </div>

        <div className="status-banner status-banner--warning">
          <Icon name="bx-info-circle" className="icon" size="1.25rem" />
          <div className="status-banner__content">
            <strong>What happens next:</strong>
            <ul style={{ margin: "0.5rem 0 0 1.5rem", paddingLeft: 0 }}>
              <li>Your subscription will be canceled immediately</li>
              <li>
                You can continue using premium features until{" "}
                {subscriptionData.renewalDate}
              </li>
              <li>No refunds will be issued for the current billing period</li>
              <li>You can reactivate your subscription anytime</li>
            </ul>
          </div>
        </div>

        <div className="btn-group" style={{ padding: "0 1rem 1rem" }}>
          <Button
            label="Keep Subscription"
            className="btn-outline"
            onClick={() => setShowCancelModal(false)}
            icon={<Icon name="bx-x" />}
          />
          <Button
            label="Yes, Cancel Subscription"
            className="btn-danger"
            onClick={handleConfirmCancel}
            loading={isCancelingSubscription}
            loadingText="Canceling..."
            icon={<Icon name="bx-trash" />}
          />
        </div>
      </Modal>

      {/* Manage Seats Modal */}
      <Modal
        isOpen={showManageSeatsModal}
        onClose={() => setShowManageSeatsModal(false)}
        title={
          seatAction === "purchase"
            ? "Purchase Additional Seats"
            : "Remove Additional Seats"
        }
      >
        <div className="settings-card__body">
          <div style={{ marginBottom: "1.5rem" }}>
            <label className="form-label">
              How many seats to {seatAction === "purchase" ? "add" : "remove"}?
            </label>
            <input
              type="number"
              min={1}
              max={
                seatAction === "purchase"
                  ? seatDetails?.availableForPurchase || 1
                  : seatDetails?.maxCanRemove || 1
              }
              value={seatsToAdd}
              onChange={(e) => {
                const value = parseInt(e.target.value) || 1;
                const max =
                  seatAction === "purchase"
                    ? seatDetails?.availableForPurchase || 1
                    : seatDetails?.maxCanRemove || 1;
                setSeatsToAdd(Math.max(1, Math.min(max, value)));
              }}
              className="form-input"
            />
            <p className="section__subtitle" style={{ marginTop: "0.2rem" }}>
              {seatAction === "purchase"
                ? `Maximum: ${seatDetails?.availableForPurchase} additional seats`
                : `Maximum: ${seatDetails?.maxCanRemove} seats (cannot remove seats in use)`}
            </p>
          </div>

          <div className="settings-card" style={{ marginBottom: "1.5rem" }}>
            <div className="settings-card__header">
              <h3 className="settings-card__title">Pricing Breakdown</h3>
            </div>
            <div className="settings-card__body">
              <KvRow
                label="Current monthly total"
                value={formatCurrency(seatCostBreakdown.currentMonthly, "USD")}
              />
              <KvRow
                label={`${seatAction === "purchase" ? "+" : "-"} ${seatsToAdd} seat${seatsToAdd !== 1 ? "s" : ""} × ${formatCurrency(seatDetails?.pricePerSeatCents || 0, "USD")}`}
                value={`${seatAction === "purchase" ? "+" : "-"}${formatCurrency(seatCostBreakdown.costChange, "USD")}/mo`}
              />
              <KvRow
                label="New monthly total"
                value={
                  <strong>
                    {formatCurrency(seatCostBreakdown.newMonthly, "USD")}
                  </strong>
                }
              />
            </div>
          </div>

          <div className="status-banner status-banner--success">
            <Icon name="bx-info-circle" className="icon" size="1.25rem" />
            <div className="status-banner__content">
              <strong>Billing Information:</strong>
              <ul style={{ margin: "0.5rem 0 0 1.5rem", paddingLeft: 0 }}>
                <li>
                  Your card will be{" "}
                  {seatAction === "purchase" ? "charged" : "credited"}{" "}
                  immediately
                </li>
                <li>Prorated for the current billing period</li>
                <li>Full amount on future renewals</li>
                <li>
                  Seats {seatAction === "purchase" ? "available" : "removed"}{" "}
                  right away
                </li>
              </ul>
            </div>
          </div>

          <div className="btn-group">
            <Button
              label="Cancel"
              className="btn-outline"
              onClick={() => setShowManageSeatsModal(false)}
              disabled={isManagingSeats}
            />
            <Button
              label={`${seatAction === "purchase" ? "Purchase" : "Remove"} ${seatsToAdd} Seat${seatsToAdd !== 1 ? "s" : ""}`}
              className={
                seatAction === "purchase" ? "btn-primary" : "btn-danger"
              }
              onClick={handleConfirmManageSeats}
              loading={isManagingSeats}
              loadingText="Processing..."
              icon={<Icon name="bx-credit-card" />}
            />
          </div>
        </div>
      </Modal>
    </>
  );
};

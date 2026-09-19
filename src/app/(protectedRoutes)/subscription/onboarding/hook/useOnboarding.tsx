import { useEffect, useState } from "react";
import { useAuth } from "@store/auth.store";
import { useEntitlements } from "@hooks/contexts";
import { detectSubscriptionCurrency } from "@utils/currencyMapper";
import { ISubscriptionPlan } from "@interfaces/subscription.interface";
import { useInitSubscriptionPayment } from "@subscription/hooks/useInitSubscriptionPayment";
import { useGetSubscriptionPlans } from "@app/(auth)/register/hook/queries/useGetSubscriptionPlans";
import { useGetClientDetails } from "@app/(protectedRoutes)/client/[cuid]/account_settings/hooks/useGetClientDetails";

export function useOnboarding() {
  const { user, client } = useAuth();
  const currency = detectSubscriptionCurrency();
  const {
    data: plansResponse,
    isLoading: isLoadingPlans,
    isError: isPlansError,
  } = useGetSubscriptionPlans(currency);
  const { data: clientDetails } = useGetClientDetails(client?.cuid ?? "");

  const { initPayment, isLoading: isCheckingOut } = useInitSubscriptionPayment({
    autoRedirect: true,
  });

  const [isAnnual, setIsAnnual] = useState(false);
  const [countdown, setCountdown] = useState("48:00:00");
  const [selectedPlan, setSelectedPlan] = useState<ISubscriptionPlan | null>(
    null
  );

  const accountCategory = clientDetails?.accountType?.category;
  const plansData = (plansResponse || []).filter((p: ISubscriptionPlan) => {
    if (
      accountCategory === "business" &&
      (p.planName === "essential" || p.pricing.monthly.priceInCents === 0)
    )
      return false;
    if (accountCategory === "individual" && p.planName === "portfolio")
      return false;
    return true;
  });

  const updateCountdownDisplay = (diff: number) => {
    if (diff <= 0) {
      setCountdown("00:00:00");
      return false;
    }

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    setCountdown(
      `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    );
    return true;
  };

  useEffect(() => {
    if (plansData && plansData.length > 0 && user?.subscription) {
      const userPlanName = user.subscription.plan.name;
      const plan = plansData.find((p: any) => p.planName === userPlanName);
      setSelectedPlan(plan || plansData[0]);
    } else if (plansData && plansData.length > 0) {
      const defaultPlan =
        plansData.find((p: any) => p.planName === "growth") || plansData[0];
      setSelectedPlan(defaultPlan);
    }
  }, [plansData, user]);

  const { paymentFlow } = useEntitlements();
  const gracePeriodEndsAt = paymentFlow?.gracePeriodEndsAt;
  const hasGracePeriod = !!gracePeriodEndsAt;
  const isFreeplan = selectedPlan?.pricing.monthly.priceInCents === 0;

  useEffect(() => {
    if (!gracePeriodEndsAt) return;

    const endTime = new Date(gracePeriodEndsAt);

    const interval = setInterval(() => {
      const now = new Date();
      const diff = endTime.getTime() - now.getTime();
      const shouldContinue = updateCountdownDisplay(diff);

      if (!shouldContinue) {
        clearInterval(interval);
      }
    }, 1000);

    const initialDiff = endTime.getTime() - new Date().getTime();
    updateCountdownDisplay(initialDiff);

    return () => clearInterval(interval);
  }, [gracePeriodEndsAt]);

  const handleCheckout = () => {
    if (!client?.cuid || !selectedPlan) return;

    const billingInterval = isAnnual ? "annual" : "monthly";
    const priceId = isAnnual
      ? selectedPlan.pricing.annual.priceId
      : selectedPlan.pricing.monthly.priceId;
    const lookupKey = isAnnual
      ? selectedPlan.pricing.annual.lookUpKey
      : selectedPlan.pricing.monthly.lookUpKey;

    initPayment({
      cuid: client.cuid,
      priceId: priceId ?? undefined,
      lookupKey: lookupKey ?? undefined,
      billingInterval,
      planName: selectedPlan.planName,
    });
  };

  const handlePlanChange = (planName: string) => {
    const plan = plansData.find((p: any) => p.planName === planName);
    if (plan) {
      setSelectedPlan(plan);
    }
  };

  return {
    user,
    selectedPlan,
    plansData,
    isLoadingPlans,
    isPlansError,
    countdown,
    hasGracePeriod,
    isAnnual,
    isFreeplan,
    onBillingToggle: () => setIsAnnual((prev) => !prev),
    handleCheckout,
    isCheckingOut,
    handlePlanChange,
  };
}

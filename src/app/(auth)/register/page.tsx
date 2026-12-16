"use client";
import React from "react";
import { useSearchParams } from "next/navigation";
import {
  validateSubscriptionCurrency,
  detectSubscriptionCurrency,
} from "@utils/currencyMapper";
import {
  VALID_BILLING_INTERVALS,
  type SubscriptionPlan,
  type BillingInterval,
  VALID_PLAN_NAMES,
} from "@utils/constants";

import { RegisterView } from "./view";
import { type RegisterConfig, useRegisterLogic } from "./hook/useRegisterLogic";

export default function Register() {
  const searchParams = useSearchParams();
  const rawPlan = searchParams.get("plan");
  const rawInterval = searchParams.get("interval");
  const rawCurrency = searchParams.get("currency");

  const config: RegisterConfig = {
    currency:
      validateSubscriptionCurrency(rawCurrency) || detectSubscriptionCurrency(),
    preselectedPlan: (VALID_PLAN_NAMES as readonly string[]).includes(
      rawPlan || ""
    )
      ? (rawPlan as SubscriptionPlan)
      : null,
    preselectedInterval: (
      VALID_BILLING_INTERVALS as readonly string[]
    ).includes(rawInterval || "")
      ? (rawInterval as BillingInterval)
      : "monthly",
  };

  const {
    form,
    isPending,
    currentStep,
    nextStep,
    prevStep,
    accountType,
    goToPlanSelection,
    goToAccountTypeSelection,
    handleSelectAccountType,
    handleOnChange,
    handleSubmit,
    selectedPlan,
    handleSelectPlan,
    plansData,
    isLoadingPlans,
    isPlansError,
    registrationSuccess,
    locationCountry,
    preselectedInterval,
    captchaWidget,
    isCaptchaReady,
  } = useRegisterLogic(config);

  return (
    <RegisterView
      form={form}
      isPending={isPending}
      currentStep={currentStep}
      nextStep={nextStep}
      prevStep={prevStep}
      accountType={accountType}
      goToPlanSelection={goToPlanSelection}
      goToAccountTypeSelection={goToAccountTypeSelection}
      handleSelectAccountType={handleSelectAccountType}
      handleOnChange={handleOnChange}
      handleSubmit={handleSubmit}
      selectedPlan={selectedPlan}
      handleSelectPlan={handleSelectPlan}
      plansData={plansData}
      isLoadingPlans={isLoadingPlans}
      isPlansError={isPlansError}
      registrationSuccess={registrationSuccess}
      locationCountry={locationCountry}
      preselectedInterval={preselectedInterval}
      captchaWidget={captchaWidget}
      isCaptchaReady={isCaptchaReady}
    />
  );
}

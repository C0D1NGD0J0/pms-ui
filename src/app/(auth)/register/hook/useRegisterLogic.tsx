import { useForm } from "@mantine/form";
import { authService } from "@services/auth";
import { ISignupForm } from "@interfaces/index";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "mantine-form-zod-resolver";
import { useErrorHandler } from "@hooks/useErrorHandler";
import { SignupSchema } from "@validations/auth.validations";
import { IServerSubscriptionPlan } from "@interfaces/subscription.interface";
import { ChangeEvent, useCallback, useEffect, useState, useRef } from "react";
import {
  type SubscriptionPlan,
  type BillingInterval,
  SUBSCRIPTION_PLANS,
  VALID_PLAN_NAMES,
} from "@utils/constants";

import { useGetSubscriptionPlans } from "./queries/useGetSubscriptionPlans";

export interface RegisterConfig {
  preselectedPlan?: SubscriptionPlan | null;
  preselectedInterval?: BillingInterval;
  currency?: string;
}

// TEMP: demo account (demo-video/fixtures/demo-data.json → accounts.canada) for
// manually testing signup. Dev-only so it can never ship; remove when done.
const DEV_SIGNUP_PREFILL =
  process.env.NODE_ENV === "development"
    ? {
        firstName: "Nacho",
        lastName: "Libre",
        email: "nacho.libre@nachoproperties.ca",
        password: "NachoLibre123!",
        cpassword: "NachoLibre123!",
        location: "Toronto, Ontario, Canada",
        phoneNumber: "+14165550100",
        displayName: "Nacho Properties",
        companyProfile: {
          tradingName: "Nacho Properties",
          legalEntityName: "Nacho Properties Inc.",
          website: "https://nachoproperties.ca",
          companyEmail: "legal@nachoproperties.ca",
          companyPhone: "+14165550100",
          companyAddress: "88 Kensington Avenue, Toronto, ON M5T 2K2, Canada",
        },
      }
    : {};

export function useRegisterLogic(config?: RegisterConfig) {
  const { handleMutationError } = useErrorHandler();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: authService.signup,
    onError: (error) => {
      handleMutationError(error, "Registration failed");
    },
  });
  const {
    data: plansData,
    isLoading: isLoadingPlans,
    isError: isPlansError,
  } = useGetSubscriptionPlans(config?.currency);
  const hasAppliedPreselection = useRef(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [accountType, setAccountType] = useState<
    "business" | "individual" | null
  >(null);
  const [selectedPlan, setSelectedPlan] = useState<
    "essential" | "growth" | "portfolio" | "enterprise" | null
  >(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  const form = useForm<ISignupForm, (values: ISignupForm) => ISignupForm>({
    validateInputOnChange: true,
    initialValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      cpassword: "",
      location: "",
      accountType: {
        planId: "",
        lookUpKey: undefined,
        planName: "" as "essential" | "growth" | "portfolio" | "enterprise",
        isEnterpriseAccount: false,
        category: "individual" as const,
        billingInterval: "monthly" as const,
      },
      phoneNumber: "",
      displayName: "",
      companyProfile: {
        tradingName: "",
        legalEntityName: "",
        website: "",
        companyEmail: "",
        companyPhone: "",
        companyAddress: "",
      },
      termsAccepted: false as unknown as true,
      dataProcessingConsent: false as unknown as true,
      ...DEV_SIGNUP_PREFILL,
    },
    validate: zodResolver(SignupSchema) as any,
  });

  const autoSelectPlan = useCallback(
    (
      planName: SubscriptionPlan,
      acctType: "business" | "individual"
    ): boolean => {
      const matched = plansData?.find(
        (p: IServerSubscriptionPlan) => p.planName === planName
      );
      if (!matched) return false;

      const interval = config?.preselectedInterval ?? "monthly";
      const pricing =
        interval === "annual"
          ? matched.pricing.annual
          : matched.pricing.monthly;

      setSelectedPlan(planName);
      form.setFieldValue("accountType", {
        planId: pricing.priceId || "",
        planName,
        category: acctType,
        lookUpKey: pricing.lookUpKey || undefined,
        isEnterpriseAccount: acctType === "business",
        billingInterval: interval,
      });
      setCurrentStep(2);
      return true;
    },
    [plansData, config?.preselectedInterval, form]
  );

  useEffect(() => {
    if (
      hasAppliedPreselection.current ||
      !config?.preselectedPlan ||
      !plansData?.length
    )
      return;

    const plan = config.preselectedPlan;
    if (!(VALID_PLAN_NAMES as readonly string[]).includes(plan)) return;

    if (plan === SUBSCRIPTION_PLANS.ESSENTIAL) {
      setAccountType("individual");
      autoSelectPlan(plan, "individual");
    } else if (plan === SUBSCRIPTION_PLANS.PORTFOLIO) {
      setAccountType("business");
      autoSelectPlan(plan, "business");
    }
    // growth: wait for user to pick account type in Step 0

    hasAppliedPreselection.current = true;
  }, [plansData, config?.preselectedPlan, autoSelectPlan]);

  const handleSelectAccountType = (type: "business" | "individual") => {
    setAccountType(type);

    if (config?.preselectedPlan && plansData?.length) {
      const plan = config.preselectedPlan;
      const isValid = !(
        (type === "business" && plan === SUBSCRIPTION_PLANS.ESSENTIAL) ||
        (type === "individual" && plan === SUBSCRIPTION_PLANS.PORTFOLIO)
      );
      if (isValid && autoSelectPlan(plan, type)) return;
    }

    setCurrentStep(1);
  };

  const handleSelectPlan = (
    plan: SubscriptionPlan,
    pricingId: string | null,
    lookUpKey: string | null,
    billingInterval: BillingInterval
  ) => {
    setSelectedPlan(plan);
    form.setFieldValue("accountType", {
      planId: pricingId || "",
      planName: plan,
      category: accountType as "individual" | "business",
      lookUpKey: lookUpKey || undefined,
      isEnterpriseAccount: accountType === "business",
      billingInterval,
    });
    setCurrentStep(2);
  };

  const nextStep = () => {
    form.validate();
    setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    setCurrentStep(currentStep - 1);
  };

  const goToPlanSelection = () => {
    setCurrentStep(1);
  };

  const goToAccountTypeSelection = () => {
    setCurrentStep(0);
  };

  const handleOnChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement> | string,
    field?: keyof ISignupForm
  ) => {
    if (typeof e === "string" && field) {
      form.setFieldValue(field, e);
      return;
    } else if (typeof e !== "string") {
      const value =
        e.target.type === "checkbox"
          ? (e.target as HTMLInputElement).checked
          : e.target.value;
      form.setFieldValue(field || e.target.name, value);
    }
  };

  const handleSubmit = async (values: typeof form.values) => {
    try {
      const formData = {
        ...values,
      };
      if (!values.accountType.isEnterpriseAccount) {
        formData.companyProfile = undefined;
      }
      await mutateAsync(formData);
      form.reset();
      setRegistrationSuccess(true);
    } catch {
      // error handling is now centralized via global error handler
    }
  };

  return {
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
    preselectedInterval: config?.preselectedInterval,
  };
}

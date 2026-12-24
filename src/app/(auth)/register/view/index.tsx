import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { ChangeEvent, useState } from "react";
import TenantLogo from "@components/TenantLogo";
import { ISignupForm } from "@interfaces/index";
import { UseFormReturnType } from "@mantine/form";
import { Button, Form } from "@components/FormElements";
import { useNotification } from "@hooks/useNotification";
import { type SubscriptionPlan, type BillingInterval } from "@utils/constants";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";

import CompanyInfo from "./CompanyInfo";
import SetPasswordModal from "./SetPasswordModal";
import SubscriptionPlans from "./SubscriptionPlans";
import AccountTypeSelection from "./AccountTypeSelection";
import UserInfo, { type LocationCountry } from "./UserInfo";

interface RegisterViewProps {
  form: UseFormReturnType<ISignupForm, (values: ISignupForm) => ISignupForm>;
  isPending: boolean;
  currentStep: number;
  nextStep: () => void;
  prevStep: () => void;
  accountType: "business" | "individual" | null;
  goToPlanSelection: () => void;
  goToAccountTypeSelection: () => void;
  handleSelectAccountType: (type: "business" | "individual") => void;
  handleOnChange: (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement> | string,
    field?: keyof ISignupForm
  ) => void;
  handleSubmit: (values: ISignupForm) => void;
  selectedPlan: string | null;
  handleSelectPlan: (
    plan: SubscriptionPlan,
    pricingId: string | null,
    lookUpKey: string | null,
    billingInterval: BillingInterval
  ) => void;
  plansData: any;
  isLoadingPlans: boolean;
  isPlansError: boolean;
  registrationSuccess: boolean;
  locationCountry?: LocationCountry | null;
  preselectedInterval?: BillingInterval;
  // Cloudflare Turnstile; absent when no site key is configured
  captchaWidget?: React.ReactNode;
  isCaptchaReady?: boolean;
}

export function RegisterView({
  form,
  isPending,
  currentStep,
  nextStep,
  prevStep,
  accountType,
  goToPlanSelection,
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
  isCaptchaReady = true,
}: RegisterViewProps) {
  const t = useTranslations("auth");
  const { openNotification } = useNotification();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  if (registrationSuccess) {
    return (
      <ModernAuthLayout
        brandContent={
          <AuthBrandPanel>
            <TenantLogo
              variant="compact"
              on="dark"
              width={64}
              height={64}
              className="auth-brand-panel__logo"
            />
            <h1 className="auth-brand-panel__title">
              {t("register.successTitle")}
            </h1>
            <p className="auth-brand-panel__subtitle">
              {t("register.successSubtitle")}
            </p>
            <object
              type="image/svg+xml"
              data="/assets/auth/register-success.svg"
              className="auth-brand-panel__illustration"
            >
              Registration success illustration
            </object>
          </AuthBrandPanel>
        }
      >
        <AuthFormPanel>
          <div className="auth-success-panel">
            <div className="auth-success-panel__icon-wrapper">
              <Icon name="bx-check" className="auth-success-panel__icon" />
            </div>
            <h2 className="auth-success-panel__title">
              {t("register.accountCreated")}
            </h2>
            <p className="auth-success-panel__subtitle">
              {t("register.checkEmailMessage")}
            </p>
            <p className="auth-success-panel__message">
              {t("register.activationInstructions")}
            </p>
            <Link href="/login" className="btn btn-primary btn-block">
              <Icon name="bx-log-in" /> {t("register.goToLogin")}
            </Link>
          </div>
        </AuthFormPanel>
      </ModernAuthLayout>
    );
  }

  if (currentStep === 0) {
    return (
      <ModernAuthLayout
        brandContent={
          <AuthBrandPanel>
            <TenantLogo
              variant="compact"
              on="dark"
              width={64}
              height={64}
              className="auth-brand-panel__logo"
            />
            <h1 className="auth-brand-panel__title">{t("register.title")}</h1>
            <p className="auth-brand-panel__subtitle">{t("brand.tagline")}</p>
            <ul className="auth-brand-panel__highlights">
              <li>
                <Icon name="bx-check-circle" /> Rent Collection
              </li>
              <li>
                <Icon name="bx-check-circle" /> Lease Management
              </li>
              <li>
                <Icon name="bx-check-circle" /> Maintenance Tracking
              </li>
              <li>
                <Icon name="bx-check-circle" /> Tenant Portal
              </li>
            </ul>
            <object
              type="image/svg+xml"
              data="/assets/auth/register-type.svg"
              className="auth-brand-panel__illustration"
            >
              Account type illustration
            </object>
          </AuthBrandPanel>
        }
      >
        <AuthFormPanel
          title="How do you manage properties?"
          subtitle="Choose the option that best describes your setup."
          footer={
            <>
              {t("register.haveAccount")}{" "}
              <Link href="/login">{t("register.signIn")}</Link>
            </>
          }
        >
          <AccountTypeSelection onSelectAccountType={handleSelectAccountType} />
        </AuthFormPanel>
      </ModernAuthLayout>
    );
  }

  if (currentStep === 1) {
    return (
      <div className="register-plan-wrapper">
        <SubscriptionPlans
          onSelectPlan={handleSelectPlan}
          plansData={plansData}
          isLoadingPlans={isLoadingPlans}
          isPlansError={isPlansError}
          accountType={accountType}
          initialInterval={preselectedInterval}
        />
      </div>
    );
  }

  const handleOpenPasswordModal = () => {
    const { errors } = form.validate();
    const nonPasswordErrors = Object.keys(errors).filter(
      (k) => k !== "password" && k !== "cpassword"
    );
    if (nonPasswordErrors.length > 0) {
      openNotification(
        "error",
        "Please Complete the Form",
        "Correct the highlighted fields and accept the terms to continue."
      );
      return;
    }
    setPasswordModalOpen(true);
  };

  const isFormReady =
    !!form.values.firstName &&
    !!form.values.lastName &&
    !!form.values.email &&
    !!form.values.termsAccepted &&
    !!form.values.dataProcessingConsent;

  const isBusinessAccount = form.values.accountType.isEnterpriseAccount;

  const renderButtons = () => {
    if (currentStep === 2 && isBusinessAccount) {
      return (
        <div className="btn-group">
          <Button
            label="Next"
            onClick={nextStep}
            iconPosition="right"
            className="btn-primary btn-block"
            icon={<Icon name="bx-right-arrow-circle" />}
          />
        </div>
      );
    } else if (currentStep === 3 && isBusinessAccount) {
      return (
        <div className="btn-group">
          <Button
            label="Back"
            onClick={prevStep}
            className="btn-outline btn-full"
            icon={<Icon name="bx-arrow-back" />}
          />
          <Button
            onClick={handleOpenPasswordModal}
            iconPosition="right"
            loading={isPending}
            disabled={!isFormReady || isPending}
            loadingText="Creating account..."
            className="btn-primary btn-full"
            icon={<Icon name="bxs-user-account" />}
            label="Create Account"
          />
        </div>
      );
    } else {
      return (
        <div className="btn-group">
          <Button
            onClick={handleOpenPasswordModal}
            disabled={!isFormReady || isPending}
            iconPosition="right"
            loading={isPending}
            loadingText="Creating account..."
            className="btn-primary btn-block"
            icon={<Icon name="bxs-user-account" />}
            label="Create Account"
          />
        </div>
      );
    }
  };

  return (
    <>
      <ModernAuthLayout
        brandContent={
          <AuthBrandPanel>
            <TenantLogo
              variant="compact"
              on="dark"
              width={64}
              height={64}
              className="auth-brand-panel__logo"
            />
            <h1 className="auth-brand-panel__title">{t("register.title")}</h1>
            <p className="auth-brand-panel__subtitle">{t("brand.tagline")}</p>
            <ul className="auth-brand-panel__highlights">
              <li>
                <Icon name="bx-check-circle" /> Free to Start
              </li>
              <li>
                <Icon name="bx-check-circle" /> No Credit Card Required
              </li>
              <li>
                <Icon name="bx-check-circle" /> Setup in Minutes
              </li>
            </ul>
            <object
              type="image/svg+xml"
              data="/assets/auth/register-form.svg"
              className="auth-brand-panel__illustration"
            >
              Registration illustration
            </object>
          </AuthBrandPanel>
        }
      >
        <AuthFormPanel
          title={
            currentStep === 2 ? "Create Your Account" : "Company Information"
          }
          subtitle={
            selectedPlan
              ? `Selected Plan: ${selectedPlan.charAt(0).toUpperCase() + selectedPlan.slice(1)}`
              : undefined
          }
          footer={
            <>
              {t("register.haveAccount")}{" "}
              <Link href="/login">{t("register.signIn")}</Link>
            </>
          }
        >
          <Form
            onSubmit={(e) => e.preventDefault()}
            id="auth-form"
            disabled={isPending}
            autoComplete="off"
          >
            {currentStep === 2 ? (
              <UserInfo
                formContext={form}
                onChange={handleOnChange}
                onChangePlan={goToPlanSelection}
                selectedPlan={selectedPlan}
                locationCountry={locationCountry}
              />
            ) : (
              <CompanyInfo formContext={form} onChange={handleOnChange} />
            )}
            {/* Honeypot: hidden from people and screen readers; bots fill every field */}
            <div className="sr-only" aria-hidden="true">
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={form.values.website ?? ""}
                onChange={(e) => form.setFieldValue("website", e.target.value)}
              />
            </div>
            {renderButtons()}
          </Form>
        </AuthFormPanel>
      </ModernAuthLayout>

      <SetPasswordModal
        isOpen={passwordModalOpen}
        isPending={isPending}
        onClose={() => setPasswordModalOpen(false)}
        onChange={handleOnChange}
        onSubmit={handleSubmit}
        formContext={form}
        captchaWidget={captchaWidget}
        isCaptchaReady={isCaptchaReady}
      />
    </>
  );
}

import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { ChangeEvent, useState } from "react";
import { ISignupForm } from "@interfaces/index";
import { UseFormReturnType } from "@mantine/form";
import { Button, Form } from "@components/FormElements";
import { type SubscriptionPlan, type BillingInterval } from "@utils/constants";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";

import UserInfo from "./UserInfo";
import CompanyInfo from "./CompanyInfo";
import SetPasswordModal from "./SetPasswordModal";
import SubscriptionPlans from "./SubscriptionPlans";
import AccountTypeSelection from "./AccountTypeSelection";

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
  preselectedInterval?: BillingInterval;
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
  preselectedInterval,
}: RegisterViewProps) {
  const t = useTranslations("auth");
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  if (currentStep === 0) {
    return (
      <ModernAuthLayout
        brandContent={
          <AuthBrandPanel>
            <img
              src="/assets/imgs/logo-compact-dark.svg"
              alt="PropertyDesk"
              className="auth-brand-panel__logo"
            />
            <h1 className="auth-brand-panel__title">{t("register.title")}</h1>
            <p className="auth-brand-panel__subtitle">{t("brand.tagline")}</p>
            <div className="auth-brand-panel__stats">
              <div className="auth-brand-panel__stat">
                <span className="auth-brand-panel__stat-value">10K+</span>
                <span className="auth-brand-panel__stat-label">
                  Active Users
                </span>
              </div>
              <div className="auth-brand-panel__stat">
                <span className="auth-brand-panel__stat-value">50K+</span>
                <span className="auth-brand-panel__stat-label">
                  Properties Managed
                </span>
              </div>
              <div className="auth-brand-panel__stat">
                <span className="auth-brand-panel__stat-value">$2B+</span>
                <span className="auth-brand-panel__stat-label">
                  Rent Collected
                </span>
              </div>
            </div>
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
    form.validate();
    const nonPasswordErrors = Object.keys(form.errors).filter(
      (k) => k !== "password" && k !== "cpassword"
    );
    if (nonPasswordErrors.length === 0) {
      setPasswordModalOpen(true);
    }
  };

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
            <img
              src="/assets/imgs/logo-compact-dark.svg"
              alt="PropertyDesk"
              className="auth-brand-panel__logo"
            />
            <h1 className="auth-brand-panel__title">{t("register.title")}</h1>
            <p className="auth-brand-panel__subtitle">{t("brand.tagline")}</p>
            <div className="auth-brand-panel__stats">
              <div className="auth-brand-panel__stat">
                <span className="auth-brand-panel__stat-value">10K+</span>
                <span className="auth-brand-panel__stat-label">
                  Active Users
                </span>
              </div>
              <div className="auth-brand-panel__stat">
                <span className="auth-brand-panel__stat-value">50K+</span>
                <span className="auth-brand-panel__stat-label">
                  Properties Managed
                </span>
              </div>
              <div className="auth-brand-panel__stat">
                <span className="auth-brand-panel__stat-value">$2B+</span>
                <span className="auth-brand-panel__stat-label">
                  Rent Collected
                </span>
              </div>
            </div>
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
              />
            ) : (
              <CompanyInfo formContext={form} onChange={handleOnChange} />
            )}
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
      />
    </>
  );
}

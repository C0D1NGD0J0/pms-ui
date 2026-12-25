import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import TenantLogo from "@components/TenantLogo";
import { UseFormReturnType } from "@mantine/form";
import { ConsentForm } from "@components/ConsentForm";
import { AuthIconInput, Button } from "@components/FormElements/";
import { IAccountActivationForm } from "@interfaces/auth.interface";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";

interface AccountActivationViewProps {
  form: UseFormReturnType<IAccountActivationForm>;
  isPending: boolean;
  handleSubmit: (values: IAccountActivationForm) => void;
  token: string | null;
  email: string;
  setEmail: (email: string) => void;
  emailError: string;
  isSuccess: boolean;
  isPopoverOpen: boolean;
  setIsPopoverOpen: (isOpen: boolean) => void;
  showResendActivation: boolean;
  handleResendActivation: () => void;
  setEmailError: (error: string) => void;
  // Cloudflare Turnstile; absent when no site key is configured
  captchaWidget?: React.ReactNode;
  isCaptchaReady?: boolean;
}

export function AccountActivationView({
  form,
  isPending,
  handleSubmit,
  token,
  email,
  setEmail,
  emailError,
  isSuccess,
  isPopoverOpen,
  setIsPopoverOpen,
  showResendActivation,
  handleResendActivation,
  setEmailError,
  captchaWidget,
  isCaptchaReady = true,
}: AccountActivationViewProps) {
  const t = useTranslations("auth.activation");

  const renderResendActivationPopover = () => (
    <div className="resend-activation">
      <Button
        variant="plain"
        type="button"
        className="link-text resend-activation__trigger"
        onClick={() => {
          setIsPopoverOpen(!isPopoverOpen);
          setEmailError("");
        }}
      >
        Request new link
      </Button>

      {isPopoverOpen && (
        <div className="resend-activation__panel">
          <p className="resend-activation__prompt">
            Enter the email address you used for registration:
          </p>
          <AuthIconInput
            name="resendEmail"
            type="email"
            icon="bx-envelope"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={emailError}
            autoComplete="email"
          />
          {captchaWidget}
          <div className="resend-activation__actions">
            <Button
              label="Cancel"
              className="btn btn-outline"
              onClick={() => {
                setIsPopoverOpen(false);
                setEmailError("");
                setEmail("");
              }}
              type="button"
            />
            <Button
              label="Send"
              className="btn btn-primary"
              onClick={handleResendActivation}
              type="button"
              disabled={!isCaptchaReady}
            />
          </div>
        </div>
      )}
    </div>
  );

  if (!token) {
    return <Loading description="Broken url..." />;
  }

  if (isSuccess) {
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
            <h1 className="auth-brand-panel__title">{t("successTitle")}</h1>
            <p className="auth-brand-panel__subtitle">{t("successMessage")}</p>
            <object
              type="image/svg+xml"
              data="/assets/auth/activate.svg"
              className="auth-brand-panel__illustration"
            >
              Activation illustration
            </object>
          </AuthBrandPanel>
        }
      >
        <AuthFormPanel>
          <div className="auth-success-panel">
            <div className="auth-success-panel__icon-wrapper">
              <Icon
                name="bx-check-circle"
                className="auth-success-panel__icon"
              />
            </div>
            <h2 className="auth-success-panel__title">{t("successTitle")}</h2>
            <p className="auth-success-panel__subtitle">
              {t("successMessage")}
            </p>
            <Link href="/login" className="btn btn-primary btn-block">
              <Icon name="bx-log-in" /> {t("signIn")}
            </Link>
          </div>
        </AuthFormPanel>
      </ModernAuthLayout>
    );
  }

  return (
    <ModernAuthLayout
      brandContent={
        <AuthBrandPanel>
          <Icon name="bx-shield-check" className="auth-brand-panel__icon" />
          <h1 className="auth-brand-panel__title">{t("title")}</h1>
          <p className="auth-brand-panel__subtitle">{t("subtitle")}</p>
          <object
            type="image/svg+xml"
            data="/assets/auth/activate.svg"
            className="auth-brand-panel__illustration"
          >
            Activation illustration
          </object>
        </AuthBrandPanel>
      }
    >
      <AuthFormPanel
        title={t("consentTitle")}
        subtitle={t("consentDescription")}
      >
        <ConsentForm
          form={form}
          isPending={isPending}
          onSubmit={handleSubmit}
        />

        {showResendActivation && (
          <div style={{ marginTop: "1rem" }}>
            {renderResendActivationPopover()}
          </div>
        )}
      </AuthFormPanel>
    </ModernAuthLayout>
  );
}

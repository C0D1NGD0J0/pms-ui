import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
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
  today: string;
  email: string;
  setEmail: (email: string) => void;
  emailError: string;
  isSuccess: boolean;
  isPopoverOpen: boolean;
  setIsPopoverOpen: (isOpen: boolean) => void;
  showResendActivation: boolean;
  handleResendActivation: () => void;
  setEmailError: (error: string) => void;
}

export function AccountActivationView({
  form,
  isPending,
  handleSubmit,
  token,
  today,
  email,
  setEmail,
  emailError,
  isSuccess,
  isPopoverOpen,
  setIsPopoverOpen,
  showResendActivation,
  handleResendActivation,
  setEmailError,
}: AccountActivationViewProps) {
  const renderResendActivationPopover = () => (
    <div className="resend-activation">
      <button
        type="button"
        className="link-text resend-activation__trigger"
        onClick={() => {
          setIsPopoverOpen(!isPopoverOpen);
          setEmailError("");
        }}
      >
        Request new link
      </button>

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
              disabled={false}
            />
          </div>
        </div>
      )}
    </div>
  );

  if (!token) {
    return <Loading description="Broken url..." />;
  }

  return (
    <ModernAuthLayout
      brandContent={
        <AuthBrandPanel>
          <Icon name="bx-shield-check" className="auth-brand-panel__icon" />
          <h1 className="auth-brand-panel__title">Consent &amp; Activate</h1>
          <p className="auth-brand-panel__subtitle">
            Review and confirm your consent to complete account setup
          </p>
        </AuthBrandPanel>
      }
    >
      <AuthFormPanel
        title="Account Consent"
        subtitle="Please review the terms below and provide your signature to activate your account."
      >
        {isSuccess ? (
          <div className="auth-success-panel">
            <Icon name="bx-check-circle" className="success-icon" />
            <h2>Account Activated!</h2>
            <p>
              Your consent has been recorded and your account is now active.
            </p>
            <div className="btn-group">
              <Link href="/login" className="btn btn-primary">
                Login to your account
              </Link>
            </div>
          </div>
        ) : (
          <>
            <ConsentForm
              form={form}
              isPending={isPending}
              today={today}
              onSubmit={handleSubmit}
            />

            {showResendActivation && (
              <div style={{ marginTop: "1rem" }}>
                {renderResendActivationPopover()}
              </div>
            )}
          </>
        )}
      </AuthFormPanel>
    </ModernAuthLayout>
  );
}

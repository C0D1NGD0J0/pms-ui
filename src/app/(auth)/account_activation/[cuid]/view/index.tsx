import React from "react";
import Link from "next/link";
import { Popover } from "antd";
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
    <div style={{ textAlign: "center" }}>
      <Popover
        content={
          <div style={{ width: "300px", padding: "2rem" }}>
            <p style={{ marginBottom: "1rem" }}>
              Enter the email address you used for registration:
            </p>
            <div style={{ margin: "10px 0" }}>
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
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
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
        }
        title={null}
        trigger="click"
        open={isPopoverOpen}
        onOpenChange={() => {
          setIsPopoverOpen(!isPopoverOpen);
          setEmailError("");
        }}
      >
        <span
          className="link-text"
          style={{
            cursor: "pointer",
            marginBottom: "15px",
            display: "inline-block",
          }}
        >
          Request new link
        </span>
      </Popover>
    </div>
  );

  if (!token) {
    return <Loading description="Broken url..." />;
  }

  return (
    <ModernAuthLayout
      brandContent={
        <AuthBrandPanel>
          <i className="bx bx-shield-check auth-brand-panel__icon"></i>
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
            <i className="bx bx-check-circle success-icon"></i>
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

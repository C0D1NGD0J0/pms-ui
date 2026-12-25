import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import React, { useEffect, useState } from "react";

interface SocialLoginButtonsProps {
  onPasskeyLogin?: () => void;
  isLoading?: boolean;
  /** Shown only when provided — the caller decides when SMS sign-in is available */
  onSmsLogin?: () => void;
  smsLabel?: string;
  isSmsDisabled?: boolean;
}

export const SocialLoginButtons: React.FC<SocialLoginButtonsProps> = ({
  onPasskeyLogin,
  isLoading = false,
  onSmsLogin,
  smsLabel = "Text me a code",
  isSmsDisabled = false,
}) => {
  const [webAuthnStatus, setWebAuthnStatus] = useState<
    "checking" | "supported" | "unsupported"
  >("checking");

  useEffect(() => {
    setWebAuthnStatus(
      typeof window !== "undefined" &&
        typeof window.PublicKeyCredential !== "undefined"
        ? "supported"
        : "unsupported"
    );
  }, []);

  const showPasskey = webAuthnStatus !== "unsupported";
  if (!showPasskey && !onSmsLogin) return null;

  const isChecking = webAuthnStatus === "checking";

  return (
    <div className="social-login">
      <div className="social-login__divider">
        <span>Or sign in with</span>
      </div>
      <div className="social-login__buttons">
        {showPasskey && (
          <Button
            type="button"
            className="btn-secondary"
            title="Sign in using your fingerprint, face, or device PIN"
            onClick={onPasskeyLogin}
            disabled={isChecking || isLoading || !onPasskeyLogin}
            renderChildren
          >
            <Icon name="bx-fingerprint" color="#fff" />
            <span>
              {isChecking
                ? "Loading..."
                : isLoading
                  ? "Verifying..."
                  : "Sign in with Passkey"}
            </span>
          </Button>
        )}
        {onSmsLogin && (
          <Button
            type="button"
            className="btn-outline"
            onClick={onSmsLogin}
            disabled={isSmsDisabled}
            icon={<Icon name="bx-message-rounded-dots" />}
            label={smsLabel}
          />
        )}
      </div>
    </div>
  );
};

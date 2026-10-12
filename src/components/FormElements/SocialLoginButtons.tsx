import { Icon } from "@components/Icon";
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
          <button
            type="button"
            className="btn btn-secondary"
            title="Sign in using your fingerprint, face, or device PIN"
            onClick={onPasskeyLogin}
            disabled={isChecking || isLoading || !onPasskeyLogin}
          >
            <Icon name="bx-fingerprint" color="#fff" />
            <span>
              {isChecking
                ? "Loading..."
                : isLoading
                  ? "Verifying..."
                  : "Sign in with Passkey"}
            </span>
          </button>
        )}
        {onSmsLogin && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={onSmsLogin}
            disabled={isSmsDisabled}
          >
            <Icon name="bx-message-rounded-dots" />
            <span>{smsLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
};

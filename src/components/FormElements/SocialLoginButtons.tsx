import { Icon } from "@components/Icon";
import React, { useEffect, useState } from "react";

interface SocialLoginButtonsProps {
  onPasskeyLogin?: () => void;
  isLoading?: boolean;
}

export const SocialLoginButtons: React.FC<SocialLoginButtonsProps> = ({
  onPasskeyLogin,
  isLoading = false,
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

  if (webAuthnStatus === "unsupported") return null;

  const isChecking = webAuthnStatus === "checking";

  return (
    <div className="social-login">
      <div className="social-login__divider">
        <span>Or sign in with</span>
      </div>
      <div className="btn-group">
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
      </div>
    </div>
  );
};

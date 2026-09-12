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
  const [supportsWebAuthn, setSupportsWebAuthn] = useState(false);

  useEffect(() => {
    setSupportsWebAuthn(
      typeof window !== "undefined" &&
        typeof window.PublicKeyCredential !== "undefined"
    );
  }, []);

  if (!supportsWebAuthn) return null;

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
          disabled={isLoading || !onPasskeyLogin}
        >
          <Icon name="bx-fingerprint" color="#fff" />
          <span>{isLoading ? "Verifying..." : "Sign in with Passkey"}</span>
        </button>
      </div>
    </div>
  );
};

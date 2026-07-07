import React from "react";
import { Icon } from "@components/Icon";

export const SocialLoginButtons: React.FC = () => {
  return (
    <div className="social-login">
      <div className="social-login__divider">
        <span>Or continue with</span>
      </div>
      <div className="btn-group">
        <button
          type="button"
          disabled
          className="btn btn-outline btn-full social-login__sso-btn"
          title="SSO login coming soon"
        >
          <Icon name="bx-lock-alt" />
          <span>SSO Login</span>
          <span className="social-login__coming-soon">Coming Soon</span>
        </button>
      </div>
    </div>
  );
};

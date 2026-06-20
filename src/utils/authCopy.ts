/**
 * Auth page copy — centralized strings for all authentication pages.
 * Pulled from marketing site (propertydesk-v2-site) for brand consistency.
 *
 * When i18n is implemented, these become the "en" dictionary entries.
 */

export const APP_NAME = "PropertyDesk";

export const authCopy = {
  brand: {
    name: APP_NAME,
    tagline: "Your Rental Operation, One Dashboard",
    description:
      "You got into real estate to build wealth, not to chase rent checks. PropertyDesk puts your entire rental operation in one dashboard — so you can spend less time managing and more time growing.",
    features: [
      { icon: "bx-money", text: "Collect rent online with automated reminders" },
      { icon: "bx-edit", text: "Sign leases digitally from anywhere" },
      { icon: "bx-wrench", text: "Track and resolve maintenance requests" },
      { icon: "bx-bar-chart-alt-2", text: "Real-time reporting and analytics" },
    ],
  },

  login: {
    title: "Welcome Back",
    emailLabel: "Email Address",
    emailPlaceholder: "Enter your email",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter your password",
    rememberMe: "Remember me",
    forgotPassword: "Forgot password?",
    continueBtn: "Continue",
    signInBtn: "Sign In",
    verifyBtn: "Verify",
    checkingBtn: "Checking...",
    signingInBtn: "Signing in...",
    backBtn: "Back",
    noAccount: "Don't have an account?",
    signUp: "Sign up for free",
    otpPrompt: (maskedPhone: string) =>
      `Enter the 6-digit code sent to ${maskedPhone}`,
    otpLabel: "Verification Code",
    otpPlaceholder: "Enter 6-digit code",
    resendCode: "Resend code",
  },

  register: {
    title: `Join ${APP_NAME}`,
    subtitle: "Create your account to get started",
    accountType: {
      title: "Let's Get Started",
      subtitle: "Tell us a bit about yourself to personalize your experience",
      individual: {
        title: "Individual",
        description:
          "I own or manage a small number of rental properties and handle operations myself.",
        cta: "Continue as Individual",
      },
      business: {
        title: "Business",
        description:
          "I'm part of a property management company or manage properties on behalf of owners.",
        cta: "Continue as Business",
      },
    },
    plans: {
      title: "Choose Your Plan",
      subtitle: "Start free and upgrade anytime as you grow",
      monthlyLabel: "Monthly",
      annualLabel: "Annual",
      annualSavings: "Save up to 20%",
      essential: {
        tagline: "For individual landlords",
        cta: "Start Free",
      },
      growth: {
        tagline: "For growing property managers",
        cta: "Get Started",
      },
      portfolio: {
        tagline: "For established businesses",
        cta: "Get Started",
      },
      enterprise: {
        title: "Need a Custom Solution?",
        description:
          "For portfolios over 200 units. Custom pricing, dedicated support, and API access.",
        cta: "Contact Sales",
      },
    },
    password: {
      title: "Set Your Password",
      subtitle: "Almost there! Create a secure password for your account.",
    },
    haveAccount: "Already have an account?",
    signIn: "Sign in",
  },

  forgotPassword: {
    title: "Forgot Password?",
    subtitle: "Enter your email and we'll send you a link to reset your password.",
    emailLabel: "Email Address",
    emailPlaceholder: "Enter your registered email",
    submitBtn: "Send Reset Link",
    sendingBtn: "Sending...",
    backToLogin: "Back to login",
    successTitle: "Check Your Email",
    successMessage:
      "If an account exists with that email, you'll receive a password reset link shortly.",
  },

  resetPassword: {
    title: "Create New Password",
    subtitle: "Enter a new password for your account.",
    passwordLabel: "New Password",
    passwordPlaceholder: "Enter new password",
    confirmLabel: "Confirm Password",
    confirmPlaceholder: "Confirm your new password",
    submitBtn: "Reset Password",
    resettingBtn: "Resetting...",
    successTitle: "Password Reset",
    successMessage: "Your password has been successfully reset. You can now sign in.",
    signIn: "Sign in",
  },

  activation: {
    title: "Activate Your Account",
    subtitle: "Review and accept the terms to activate your account.",
    consentTitle: "Account Consent",
    consentDescription:
      "By activating your account, you agree to our Terms of Service and Privacy Policy.",
    activateBtn: "I Consent & Activate",
    activatingBtn: "Activating...",
    successTitle: "Account Activated!",
    successMessage: "Your account is now active. You can sign in to get started.",
    signIn: "Sign in to your account",
  },

  invite: {
    title: `Join ${APP_NAME}`,
    subtitle: "You've been invited to join a property management team.",
    steps: {
      details: "Invitation Details",
      setup: "Account Setup",
      consent: "Terms & Privacy",
    },
    acceptBtn: "I Consent & Create Account",
    acceptingBtn: "Creating account...",
    declineBtn: "Decline Invitation",
    consent: {
      title: "Terms of Use & Data Privacy",
      dataCollection:
        "We collect information necessary to provide property management services, including your contact details, employment information, and activity within the platform.",
      communication:
        "You may receive email notifications about property updates, maintenance requests, lease changes, and other operational communications relevant to your role.",
      dataRetention:
        "Your data is retained for the duration of your account activity and as required by applicable regulations. You may request data deletion at any time.",
      thirdParty:
        "We use trusted third-party services for payment processing (Stripe), communication, and analytics. Your data is shared only as necessary to provide these services.",
    },
  },
} as const;

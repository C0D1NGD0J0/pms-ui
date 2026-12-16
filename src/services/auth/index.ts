import axios from "@configs/axios";
import { ICurrentUser, ISignupForm } from "@interfaces/auth.interface";
import type { PaymentMethodData } from "@interfaces/payment.interface";

class AuthService {
  private baseUrl;
  private axiosConfig = {};

  constructor() {
    this.baseUrl = `/api/v1/auth`;
  }

  /** ISO-2 codes a landlord can sign up from (public; the API enforces the same list). */
  getSignupCountries = async () => {
    const res = await axios.get<{
      success: boolean;
      data: { countries: string[] };
    }>(`${this.baseUrl}/signup_countries`);
    return res.data;
  };

  // Public forms send their Cloudflare Turnstile token in a header the API checks
  private captchaHeaders = (captchaToken?: string) =>
    captchaToken ? { headers: { "x-captcha-token": captchaToken } } : {};

  signup = async (data: ISignupForm, captchaToken?: string) => {
    try {
      const res = await axios.post(`${this.baseUrl}/signup`, data, {
        ...this.axiosConfig,
        ...this.captchaHeaders(captchaToken),
        formId: "signup",
      });
      return res;
    } catch (error) {
      throw error;
    }
  };

  login = async (data: {
    email: string;
    password?: string;
    otp?: string;
    requestOtp?: boolean;
    rememberMe?: boolean;
  }) => {
    try {
      const res = await axios.post<{
        step: "password_required" | "otp_sent" | "authenticated";
        loginType?: "password" | "otp";
        /** Platform-wide flag on the email step; never account-specific */
        smsLogin?: boolean;
        accounts?: Array<{ cuid: string; clientDisplayName: string }>;
        activeAccount?: { cuid: string; clientDisplayName: string };
        msg: string;
      }>(`${this.baseUrl}/login`, data, {
        ...this.axiosConfig,
        formId: "login",
      });

      return res;
    } catch (error) {
      throw error;
    }
  };

  currentuser = async (cuid: string) => {
    try {
      if (!cuid) return;
      const res = await axios.get<{ success: boolean; data: ICurrentUser }>(
        `${this.baseUrl}/${cuid}/me`
      );

      return res;
    } catch (error) {
      throw error;
    }
  };

  logout = async (cuid: string | undefined) => {
    try {
      if (!cuid) return;
      const res = await axios.delete(
        `${this.baseUrl}/${cuid}/logout`,
        undefined,
        {
          ...this.axiosConfig,
          formId: "logout",
        }
      );
      return res;
    } catch (error) {
      throw error;
    }
  };

  submitFeedback = async (
    cuid: string,
    data: { category: string; message: string; rating?: number }
  ) => {
    try {
      const res = await axios.post(`${this.baseUrl}/${cuid}/feedback`, data, {
        ...this.axiosConfig,
        formId: "feedback",
      });
      return res;
    } catch {
      // Fire-and-forget — don't block logout on failure
    }
  };

  accountActivation = async (
    cuid: string,
    data: {
      token: string;
      firstName: string;
      lastName: string;
      consentDate: string;
    }
  ) => {
    try {
      const res = await axios.patch(
        `${this.baseUrl}/${cuid}/account_activation?t=${data.token}`,
        {
          firstName: data.firstName,
          lastName: data.lastName,
          consentDate: data.consentDate,
        },
        { ...this.axiosConfig, formId: "account-activation" }
      );
      return res;
    } catch (error) {
      throw error;
    }
  };

  confirmEmailChange = async (token: string) => {
    const res = await axios.patch(
      `${this.baseUrl}/email_change/confirm?t=${encodeURIComponent(token)}`,
      {},
      { ...this.axiosConfig, formId: "email-change-confirm" }
    );
    return res.data;
  };

  resendActivationLink = async (email: string, captchaToken?: string) => {
    try {
      const res = await axios.patch(
        `${this.baseUrl}/resend_activation_link`,
        { email },
        {
          ...this.axiosConfig,
          ...this.captchaHeaders(captchaToken),
          formId: "resend-activation-link",
        }
      );
      return res;
    } catch (error) {
      throw error;
    }
  };

  forgotPassword = async (email: string, captchaToken?: string) => {
    try {
      const res = await axios.patch(
        `${this.baseUrl}/forgot_password`,
        { email },
        {
          ...this.axiosConfig,
          ...this.captchaHeaders(captchaToken),
          formId: "forgot-password",
        }
      );
      return res;
    } catch (error) {
      throw error;
    }
  };

  resetPassword = async (token: string, password: string) => {
    try {
      const res = await axios.patch(
        `${this.baseUrl}/reset_password`,
        { resetToken: token, password },
        { ...this.axiosConfig, formId: "reset-password" }
      );
      return res;
    } catch (error) {
      throw error;
    }
  };

  changePassword = async (data: {
    currentPassword: string;
    newPassword: string;
  }) => {
    const res = await axios.patch(`${this.baseUrl}/change_password`, data, {
      ...this.axiosConfig,
      formId: "change-password",
    });
    return res;
  };

  refreshToken = async () => {
    try {
      const res = await axios.post(`${this.baseUrl}/refresh_token`);
      return res;
    } catch (error) {
      throw error;
    }
  };

  completeOnboarding = async (cuid: string, data: Record<string, any>) => {
    try {
      const res = await axios.post(
        `${this.baseUrl}/${cuid}/complete_onboarding`,
        data,
        { ...this.axiosConfig, formId: "complete-onboarding" }
      );
      return res;
    } catch (error) {
      throw error;
    }
  };

  /** The owner's linked account in the other market; the API switches the session to it. */
  addLinkedAccount = async (
    cuid: string,
    data: { displayName: string; location: string }
  ) => {
    const res = await axios.post<{
      msg: string;
      activeAccount: { cuid: string; clientDisplayName: string };
    }>(`${this.baseUrl}/${cuid}/add_account`, data, {
      ...this.axiosConfig,
      formId: "add-linked-account",
    });
    return res;
  };

  switchClientAccount = async (cuid: string) => {
    try {
      // axios.patch<T> returns response.data typed as T — pass the inner data shape directly
      const res = await axios.patch<{
        accessToken: string;
        refreshToken: string;
        activeAccount: { cuid: string; clientDisplayName: string };
      }>(
        `${this.baseUrl}/switch_client_account`,
        { clientId: cuid },
        {
          ...this.axiosConfig,
          formId: "switch-client-account",
        }
      );
      return res;
    } catch (error) {
      throw error;
    }
  };

  chargeFirstPayment = async (cuid: string) => {
    try {
      const res = await axios.post<{
        success: boolean;
        data: {
          skipped: boolean;
          reason?: string;
          pytuid?: string;
          baseAmount?: number;
          currency?: string;
        };
      }>(
        `${this.baseUrl}/${cuid}/charge_first_payment`,
        {},
        {
          ...this.axiosConfig,
          formId: "charge-first-payment",
        }
      );
      return res.data;
    } catch (error) {
      throw error;
    }
  };

  getPaymentMethod = async (cuid: string) => {
    try {
      const res = await axios.get<{
        success: boolean;
        data: PaymentMethodData & {
          connectedAccountId?: string;
          paymentMethodId?: string;
        };
      }>(`${this.baseUrl}/${cuid}/payment_method`);
      return res.data;
    } catch (error) {
      throw error;
    }
  };

  removePaymentMethod = async (cuid: string) => {
    try {
      const res = await axios.delete<{ success: boolean; data: null }>(
        `${this.baseUrl}/${cuid}/payment_method`,
        undefined,
        { ...this.axiosConfig, formId: "remove-payment-method" }
      );
      return res.data;
    } catch (error) {
      throw error;
    }
  };

  setupPaymentIntent = async (
    cuid: string,
    returnUrl: string,
    cancelUrl: string,
    paymentMethodType: "bank" | "card" = "bank"
  ) => {
    try {
      const res = await axios.post<{
        success: boolean;
        data: {
          requiresSetup: boolean;
          url?: string;
          paymentMethod?: string;
          reason?: string;
        };
      }>(
        `${this.baseUrl}/${cuid}/setup_payment_intent`,
        { returnUrl, cancelUrl, paymentMethodType },
        { ...this.axiosConfig, formId: "setup-payment-intent" }
      );
      return res.data;
    } catch (error) {
      throw error;
    }
  };
  // ── Passkey (WebAuthn) Methods ──────────────────────────────────

  getDiscoverablePasskeyOptions = async () => {
    const res = await axios.get<{
      success: boolean;
      data: {
        options: Record<string, unknown>;
        sessionId: string;
      };
    }>(`${this.baseUrl}/passkeys/auth_options`);
    return res.data;
  };

  verifyDiscoverablePasskey = async (data: {
    sessionId: string;
    passkeyResponse: Record<string, unknown>;
    rememberMe: boolean;
  }) => {
    const res = await axios.post<{
      step: "authenticated";
      accounts?: Array<{ cuid: string; clientDisplayName: string }>;
      activeAccount?: { cuid: string; clientDisplayName: string };
      msg: string;
    }>(`${this.baseUrl}/passkeys/auth_verify`, data, {
      ...this.axiosConfig,
      formId: "passkey-login",
    });
    return res;
  };

  getPasskeyRegOptions = async (cuid: string) => {
    const res = await axios.get<{
      success: boolean;
      data: Record<string, unknown>;
    }>(`${this.baseUrl}/${cuid}/passkeys/registration_options`);
    return res.data;
  };

  verifyPasskeyReg = async (
    cuid: string,
    data: {
      friendlyName: string;
      registrationResponse: Record<string, unknown>;
    }
  ) => {
    const res = await axios.post<{
      success: boolean;
      data: {
        credentialId: string;
        friendlyName: string;
        deviceType: string;
        backedUp: boolean;
        createdAt: string;
      };
    }>(`${this.baseUrl}/${cuid}/passkeys/registration_verify`, data, {
      ...this.axiosConfig,
      formId: "passkey-register",
    });
    return res.data;
  };

  listPasskeys = async (cuid: string) => {
    const res = await axios.get<{
      success: boolean;
      data: Array<{
        credentialId: string;
        friendlyName: string;
        deviceType: string;
        backedUp: boolean;
        createdAt: string;
        lastUsedAt: string | null;
      }>;
    }>(`${this.baseUrl}/${cuid}/passkeys`);
    return res.data;
  };

  deletePasskey = async (
    cuid: string,
    data: { credentialId: string; password: string }
  ) => {
    const res = await axios.delete<{ success: boolean; data: null }>(
      `${this.baseUrl}/${cuid}/passkeys`,
      undefined,
      {
        data,
        ...this.axiosConfig,
        formId: "passkey-delete",
      }
    );
    return res.data;
  };
}

export const authService = new AuthService();

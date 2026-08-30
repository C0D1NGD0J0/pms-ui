import axios from "@configs/axios";
import { ICurrentUser, ISignupForm } from "@interfaces/auth.interface";
import type { PaymentMethodData } from "@interfaces/payment.interface";

class AuthService {
  private baseUrl;
  private axiosConfig = {};

  constructor() {
    this.baseUrl = `/api/v1/auth`;
  }

  signup = async (data: ISignupForm) => {
    try {
      const res = await axios.post(`${this.baseUrl}/signup`, data, {
        ...this.axiosConfig,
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
    rememberMe?: boolean;
  }) => {
    try {
      const res = await axios.post<{
        step: "password_required" | "otp_sent" | "authenticated";
        loginType?: "password" | "otp";
        maskedPhone?: string;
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
      const res = await axios.delete(`${this.baseUrl}/${cuid}/logout`, {
        ...this.axiosConfig,
        formId: "logout",
      });
      return res;
    } catch (error) {
      throw error;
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

  resendActivationLink = async (email: string) => {
    try {
      const res = await axios.patch(
        `${this.baseUrl}/resend_activation_link`,
        { email },
        { ...this.axiosConfig, formId: "resend-activation-link" }
      );
      return res;
    } catch (error) {
      throw error;
    }
  };

  forgotPassword = async (email: string) => {
    try {
      const res = await axios.patch(
        `${this.baseUrl}/forgot_password`,
        { email },
        { ...this.axiosConfig, formId: "forgot-password" }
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
}

export const authService = new AuthService();

"use client";
import { useForm } from "@mantine/form";
import { authService } from "@services/auth";
import { isValidLocale } from "@i18n/config";
import { useCallback, useState } from "react";
import { EventTypes } from "@services/events";
import { useAuthActions } from "@store/auth.store";
import { zodResolver } from "mantine-form-zod-resolver";
import { ILoginForm } from "@interfaces/auth.interface";
import { useNotification } from "@hooks/useNotification";
import { CURRENT_USER_QUERY_KEY } from "@utils/constants";
import { useErrorHandler, usePublish } from "@hooks/index";
import { LoginSchema } from "@validations/auth.validations";
import { useSearchParams, useRouter } from "next/navigation";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { getLocaleCookie, setLocaleCookie } from "@hooks/useLocale";

type LoginStep = "email" | "credentials";
type LoginType = "password" | "otp" | "passkey";

function getSafeReturnUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const decoded = decodeURIComponent(raw);
    const url = new URL(decoded, window.location.origin);
    return url.origin === window.location.origin
      ? url.pathname + url.search
      : null;
  } catch {
    return null;
  }
}

export function useLoginLogic() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const publish = usePublish();
  const queryClient = useQueryClient();
  const { setClient, setUser } = useAuthActions();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  // Two-step login state
  const [loginStep, setLoginStep] = useState<LoginStep>("email");
  const [loginType, setLoginType] = useState<LoginType>("password");
  const [maskedPhone, setMaskedPhone] = useState("");

  // Passkey state
  const [fallbackLoginType, setFallbackLoginType] = useState<
    "password" | "otp"
  >("password");
  const [isPasskeyPromptActive, setIsPasskeyPromptActive] = useState(false);

  // Account selection modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState("");
  const [userAccounts, setUserAccounts] = useState<
    { cuid: string; clientDisplayName: string }[]
  >([]);

  const returnUrl = getSafeReturnUrl(searchParams.get("returnUrl"));

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (data: Partial<ILoginForm>) => authService.login(data as any),
    onError: (error) => {
      handleMutationError(error, "Login process failed");
    },
  });

  const form = useForm<ILoginForm>({
    initialValues: {
      email: "",
      password: "",
      otp: "",
      rememberMe: false,
    },
    validateInputOnChange: true,
    validate: zodResolver(LoginSchema),
  });

  const getPostLoginDestination = (cuid: string) =>
    returnUrl || `/dashboard/${cuid}`;

  // Helper to handle post-auth (used by both password and passkey flows)
  const handleAuthSuccess = useCallback(
    async (response: {
      msg: string;
      accounts?: Array<{ cuid: string; clientDisplayName: string }>;
      activeAccount?: { cuid: string; clientDisplayName: string };
    }) => {
      openNotification(
        "success",
        "Login",
        response.msg || "Login was successful."
      );

      if (response.accounts && response.accounts.length > 0) {
        setIsModalOpen(true);
        setUserAccounts(response.accounts);
        return;
      }

      form.reset();
      const account = response.activeAccount!;
      publish(EventTypes.LOGIN_SUCCESS, account);

      // Fetch /me and seed cache BEFORE navigating — eliminates race condition
      // and allows locale cookie to be set before the dashboard renders
      try {
        const resp = await authService.currentuser(account.cuid);
        if (resp?.data) {
          setUser(resp.data);
          queryClient.setQueryData(CURRENT_USER_QUERY_KEY, resp.data);

          // Sync locale cookie so dashboard renders in correct language
          const lang = resp.data?.preferences?.lang as string | undefined;
          if (lang && isValidLocale(lang) && getLocaleCookie() !== lang) {
            setLocaleCookie(lang as Parameters<typeof setLocaleCookie>[0]);
          }
        }
      } catch {
        // Non-blocking — dashboard will re-fetch via useCurrentUser
      }

      router.push(getPostLoginDestination(account.cuid));
    },
    [
      form,
      publish,
      router,
      openNotification,
      getPostLoginDestination,
      setUser,
      queryClient,
    ]
  );

  // Step 1: submit email to determine login type
  const handleEmailSubmit = async () => {
    const emailError = form.validateField("email");
    if (emailError.hasError) return;

    try {
      const response = await mutateAsync({ email: form.values.email });

      if (response.step === "passkey_available") {
        setLoginType("passkey");
        setFallbackLoginType(
          (response.fallbackLoginType as "password" | "otp") || "password"
        );
        if (response.maskedPhone) setMaskedPhone(response.maskedPhone);
        setLoginStep("credentials");

        // Auto-trigger passkey browser prompt
        setIsPasskeyPromptActive(true);
        try {
          const { startAuthentication } =
            await import("@simplewebauthn/browser");
          const authResult = await startAuthentication({
            optionsJSON: response.passkeyOptions,
          } as unknown as Parameters<typeof startAuthentication>[0]);

          // Submit the passkey response to login endpoint
          const loginResult = await mutateAsync({
            email: form.values.email,
            passkeyResponse: authResult as unknown as Record<string, unknown>,
            rememberMe: form.values.rememberMe,
          } as unknown as Partial<ILoginForm>);

          if (loginResult.step === "authenticated") {
            handleAuthSuccess(loginResult);
          }
        } catch {
          // User cancelled or passkey failed — fall back
          setLoginType((response.fallbackLoginType as LoginType) || "password");
          if (response.fallbackLoginType === "otp") {
            // OTP was not sent yet — re-trigger resolveLoginType without passkey
            // User can manually enter password or request OTP
          }
        } finally {
          setIsPasskeyPromptActive(false);
        }
        return;
      }

      if (response.step === "otp_sent") {
        setLoginType("otp");
        setMaskedPhone(response.maskedPhone || "");
        setLoginStep("credentials");
        openNotification("success", "Verification", response.msg);
      } else {
        setLoginType("password");
        setLoginStep("credentials");
      }
    } catch {
      // handled by onError
    }
  };

  // Switch from passkey to fallback auth method
  const handlePasskeyFallback = () => {
    setLoginType(fallbackLoginType);
    setIsPasskeyPromptActive(false);
  };

  // Step 2: submit credentials (password or OTP)
  const handleCredentialsSubmit = async (values: ILoginForm) => {
    try {
      const payload =
        loginType === "otp"
          ? {
              email: values.email,
              otp: values.otp,
              rememberMe: values.rememberMe,
            }
          : {
              email: values.email,
              password: values.password,
              rememberMe: values.rememberMe,
            };

      const response = await mutateAsync(payload);

      if (response.step !== "authenticated") return;

      handleAuthSuccess(response);
    } catch {
      // handled by onError
    }
  };

  const handleSubmit = async (values: ILoginForm) => {
    if (loginStep === "email") {
      await handleEmailSubmit();
    } else {
      await handleCredentialsSubmit(values);
    }
  };

  // Discoverable passkey login (no email required — triggered by passkey button)
  const handleDiscoverablePasskeyLogin = async () => {
    setIsPasskeyPromptActive(true);
    try {
      const { startAuthentication } = await import("@simplewebauthn/browser");

      // 1. Get challenge options from server (no email needed)
      const challengeData = await authService.getDiscoverablePasskeyOptions();

      // 2. Browser discovers resident credentials and prompts user
      const authResult = await startAuthentication({
        optionsJSON: challengeData.options,
      } as unknown as Parameters<typeof startAuthentication>[0]);

      // 3. Verify with server
      const response = await authService.verifyDiscoverablePasskey({
        sessionId: challengeData.sessionId,
        passkeyResponse: authResult as unknown as Record<string, unknown>,
        rememberMe: form.values.rememberMe ?? false,
      });

      if (response.step === "authenticated") {
        handleAuthSuccess(response);
      }
    } catch (error) {
      const err = error as Error;
      if (err.name !== "NotAllowedError") {
        handleMutationError(error, "Passkey login failed");
      }
    } finally {
      setIsPasskeyPromptActive(false);
    }
  };

  const handleBack = () => {
    setLoginStep("email");
    setLoginType("password");
    setMaskedPhone("");
    setIsPasskeyPromptActive(false);
    form.setFieldValue("password", "");
    form.setFieldValue("otp", "");
  };

  const handleResendOTP = async () => {
    try {
      const response = await mutateAsync({ email: form.values.email });
      if (response.step === "otp_sent") {
        openNotification("success", "Verification", response.msg);
      }
    } catch {
      // handled by onError
    }
  };

  const handleSelect = (cuid: string) => {
    setSelectedClient(cuid);
  };

  const handleModalConfirm = async () => {
    const selectedAccount = userAccounts.find(
      (account) => account.cuid === selectedClient
    );
    if (selectedAccount) {
      try {
        const res = await authService.switchClientAccount(selectedAccount.cuid);
        const clientData = {
          cuid: res.activeAccount.cuid,
          displayName: res.activeAccount.clientDisplayName,
          isConnected: true,
        };
        setClient(clientData);
        publish(EventTypes.ACCOUNT_SWITCHED, clientData);
        router.push(getPostLoginDestination(res.activeAccount.cuid));
      } catch {
        openNotification(
          "error",
          "Account Switch",
          "Failed to switch account. Please try again."
        );
      }
    }
    setIsModalOpen(false);
  };

  return {
    form,
    loginStep,
    loginType,
    maskedPhone,
    isSubmitting: isPending,
    isModalOpen,
    userAccounts,
    selectedClient,
    handleSelect,
    handleModalConfirm,
    toggleModal: setIsModalOpen,
    isPasskeyPromptActive,
    handlePasskeyFallback,
    handleDiscoverablePasskeyLogin,
    handleSubmit,
    handleBack,
    handleResendOTP,
  };
}

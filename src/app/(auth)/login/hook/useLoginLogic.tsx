"use client";
import { useForm } from "@mantine/form";
import { authService } from "@services/auth";
import { isValidLocale } from "@i18n/config";
import { useCallback, useState } from "react";
import { EventTypes } from "@services/events";
import { useAuthActions } from "@store/auth.store";
import { ILoginForm } from "@interfaces/auth.interface";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { CURRENT_USER_QUERY_KEY } from "@utils/constants";
import { useErrorHandler, usePublish } from "@hooks/index";
import { LoginSchema } from "@validations/auth.validations";
import { useSearchParams, useRouter } from "next/navigation";
import { getLocaleCookie, setLocaleCookie } from "@hooks/useLocale";
import { useQueryClient, useMutation } from "@tanstack/react-query";

type LoginStep = "email" | "credentials";
type LoginType = "password" | "otp";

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

  // Two-step login state. The API answers the email step the same way for every
  // email, so the next step is always password (with SMS code and passkey as options).
  const [loginStep, setLoginStep] = useState<LoginStep>("email");
  const [loginType, setLoginType] = useState<LoginType>("password");
  const [isPasskeyPromptActive, setIsPasskeyPromptActive] = useState(false);
  // Platform-wide flag from the email step, identical for every email
  const [isSmsLoginAvailable, setIsSmsLoginAvailable] = useState(false);

  // Account selection modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState("");
  const [userAccounts, setUserAccounts] = useState<
    { cuid: string; clientDisplayName: string }[]
  >([]);

  const returnUrl = getSafeReturnUrl(searchParams.get("returnUrl"));

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (data: Partial<ILoginForm> & { requestOtp?: boolean }) =>
      authService.login(data as Parameters<typeof authService.login>[0]),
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
    validate: zod4Resolver(LoginSchema),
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
      let localeChanged = false;
      try {
        const resp = await authService.currentuser(account.cuid);
        if (resp?.data) {
          setUser(resp.data);
          queryClient.setQueryData(CURRENT_USER_QUERY_KEY, resp.data);

          // Sync locale cookie so dashboard renders in correct language
          const lang = resp.data?.preferences?.lang as string | undefined;
          if (lang && isValidLocale(lang) && getLocaleCookie() !== lang) {
            setLocaleCookie(lang as Parameters<typeof setLocaleCookie>[0]);
            localeChanged = true;
          }
        }
      } catch {
        // Non-blocking — dashboard will re-fetch via useCurrentUser
      }

      // The root layout loads the messages once; a soft navigation would keep the
      // old language, so a new locale needs a full load
      const destination = getPostLoginDestination(account.cuid);
      if (localeChanged) window.location.assign(destination);
      else router.push(destination);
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

  // Step 1: submit email, then ask for credentials
  const handleEmailSubmit = async () => {
    const emailError = form.validateField("email");
    if (emailError.hasError) return;

    try {
      const response = await mutateAsync({ email: form.values.email });
      setIsSmsLoginAvailable(response.smsLogin === true);
      setLoginType("password");
      setLoginStep("credentials");
    } catch {
      // handled by onError
    }
  };

  // Sends a code only if the account uses SMS sign-in; the reply is the same either way
  const handleRequestOTP = async () => {
    try {
      const response = await mutateAsync({
        email: form.values.email,
        requestOtp: true,
      });
      setLoginType("otp");
      openNotification("success", "Verification", response.msg);
    } catch {
      // handled by onError
    }
  };

  const handleUsePassword = () => {
    setLoginType("password");
    form.setFieldValue("otp", "");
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
    setIsPasskeyPromptActive(false);
    form.setFieldValue("password", "");
    form.setFieldValue("otp", "");
  };

  const handleSelect = (cuid: string) => {
    setSelectedClient(cuid);
  };

  const switchAccountMutation = useMutation({
    mutationFn: (cuid: string) => authService.switchClientAccount(cuid),
    onSuccess: (res) => {
      const clientData = {
        cuid: res.activeAccount.cuid,
        displayName: res.activeAccount.clientDisplayName,
        isConnected: true,
      };
      setClient(clientData);
      publish(EventTypes.ACCOUNT_SWITCHED, clientData);
      router.push(getPostLoginDestination(res.activeAccount.cuid));
      setIsModalOpen(false);
    },
    onError: () => {
      openNotification(
        "error",
        "Account Switch",
        "Failed to switch account. Please try again."
      );
      setIsModalOpen(false);
    },
  });

  const handleModalConfirm = () => {
    const selectedAccount = userAccounts.find(
      (account) => account.cuid === selectedClient
    );
    if (selectedAccount) {
      switchAccountMutation.mutate(selectedAccount.cuid);
    } else {
      setIsModalOpen(false);
    }
  };

  return {
    form,
    loginStep,
    loginType,
    isSubmitting: isPending,
    isSwitchingAccount: switchAccountMutation.isPending,
    isModalOpen,
    userAccounts,
    selectedClient,
    handleSelect,
    handleModalConfirm,
    toggleModal: setIsModalOpen,
    isPasskeyPromptActive,
    isSmsLoginAvailable,
    handleDiscoverablePasskeyLogin,
    handleSubmit,
    handleBack,
    handleRequestOTP,
    handleUsePassword,
  };
}

"use client";
import { useState } from "react";
import { useForm } from "@mantine/form";
import { authService } from "@services/auth";
import { EventTypes } from "@services/events";
import { useAuthActions } from "@store/auth.store";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "mantine-form-zod-resolver";
import { ILoginForm } from "@interfaces/auth.interface";
import { useNotification } from "@hooks/useNotification";
import { useErrorHandler, usePublish } from "@hooks/index";
import { LoginSchema } from "@validations/auth.validations";
import { useSearchParams, useRouter } from "next/navigation";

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
  const { setClient } = useAuthActions();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();

  // Two-step login state
  const [loginStep, setLoginStep] = useState<LoginStep>("email");
  const [loginType, setLoginType] = useState<LoginType>("password");
  const [maskedPhone, setMaskedPhone] = useState("");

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

  // Step 1: submit email to determine login type
  const handleEmailSubmit = async () => {
    const emailError = form.validateField("email");
    if (emailError.hasError) return;

    try {
      const response = await mutateAsync({ email: form.values.email });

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
      publish(EventTypes.LOGIN_SUCCESS, response.activeAccount);
      publish(EventTypes.GET_CURRENT_USER, response.activeAccount);
      router.push(getPostLoginDestination(response.activeAccount!.cuid));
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

  const handleBack = () => {
    setLoginStep("email");
    setLoginType("password");
    setMaskedPhone("");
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
    handleSubmit,
    handleBack,
    handleResendOTP,
  };
}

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

/**
 * Validates that a returnUrl is a safe relative path (no open redirect).
 */
function getSafeReturnUrl(raw: string | null): string | null {
  if (!raw) return null;
  const decoded = decodeURIComponent(raw);
  // Must start with / and not // (protocol-relative URL)
  if (decoded.startsWith("/") && !decoded.startsWith("//")) {
    return decoded;
  }
  return null;
}

export function useLoginLogic() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const publish = usePublish();
  const { setClient } = useAuthActions();
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState("");
  const [userAccounts, setUserAccounts] = useState<
    { cuid: string; clientDisplayName: string }[]
  >([]);

  const returnUrl = getSafeReturnUrl(searchParams.get("returnUrl"));

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (data: ILoginForm) => authService.login(data),
    onError: (error) => {
      handleMutationError(error, "Login process failed");
    },
  });

  const form = useForm<ILoginForm>({
    initialValues: {
      password: "",
      email: "",
      otpCode: "",
      rememberMe: false,
    },
    validateInputOnChange: true,
    validate: zodResolver(LoginSchema),
  });

  const getPostLoginDestination = (cuid: string) =>
    returnUrl || `/dashboard/${cuid}`;

  const handleSubmit = async (values: ILoginForm) => {
    try {
      const response = await mutateAsync(values);
      openNotification(
        "success",
        "Login",
        response.msg || "Login was successful."
      );
      if (response.accounts.length) {
        setIsModalOpen(true);
        setUserAccounts(response.accounts);
        return;
      }

      form.reset();
      publish(EventTypes.LOGIN_SUCCESS, response.activeAccount);
      publish(EventTypes.GET_CURRENT_USER, response.activeAccount);
      router.push(getPostLoginDestination(response.activeAccount.cuid));
    } catch {
      // intentionally empty — mutation errors handled by onError callback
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
    isSubmitting: isPending,
    isModalOpen,
    userAccounts,
    selectedClient,
    handleSelect,
    handleModalConfirm,
    toggleModal: setIsModalOpen,
    handleSubmit,
  };
}

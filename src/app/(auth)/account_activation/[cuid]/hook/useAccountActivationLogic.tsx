import { useForm } from "@mantine/form";
import { authService } from "@services/auth";
import { useErrorHandler } from "@src/hooks";
import { useCaptcha } from "@hooks/useCaptcha";
import { errorFormatter } from "@utils/helpers";
import { useEffect, useState, use } from "react";
import { useMutation } from "@tanstack/react-query";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { useSearchParams, useRouter } from "next/navigation";
import { IAccountActivationForm } from "@interfaces/auth.interface";
import { AccountActivationSchema } from "@validations/auth.validations";

export function useAccountActivationLogic({
  params,
}: {
  params: Promise<{ cuid: string }>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openNotification } = useNotification();
  const [emailError, setEmailError] = useState("");
  const { handleMutationError } = useErrorHandler();
  const [isSuccess, setIsSuccess] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [showResendActivation, setShowResendActivation] = useState(false);
  const [email, setEmail] = useState("");
  const token = searchParams.get("t");
  const { cuid } = use(params);
  // Only the resend form is public and sends email, so only it needs the check
  const { captchaToken, captchaWidget, isCaptchaReady, resetCaptcha } =
    useCaptcha();

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (
      values: IAccountActivationForm & {
        type: string;
        email: string;
        captchaToken?: string;
      }
    ) => {
      if (values.type === "resendCode") {
        return authService.resendActivationLink(
          values.email,
          values.captchaToken
        );
      } else if (values.type === "verifyCode") {
        return authService.accountActivation(cuid, values);
      }
      throw new Error("Unknown mutation type");
    },
    onError: (error) => {
      handleMutationError(error, "Activation Failed");
    },
  });

  const form = useForm<IAccountActivationForm>({
    initialValues: {
      token: "",
      cuid: "",
      firstName: "",
      lastName: "",
      consentDate: "",
    },
    validateInputOnChange: true,
    validate: zod4Resolver(AccountActivationSchema) as any,
  });

  useEffect(() => {
    if (token) {
      form.setFieldValue("token", token);
      form.setFieldValue("cuid", cuid);
    }
  }, [token]);

  const handleResendActivation = async () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setEmailError("Email is required");
      return;
    } else if (!emailRegex.test(email)) {
      setEmailError("Invalid email format");
      return;
    }

    setEmailError("");
    try {
      await mutateAsync({
        type: "resendCode",
        cuid,
        token: "",
        email,
        firstName: "",
        lastName: "",
        consentDate: "",
        captchaToken,
      });
      openNotification(
        "success",
        "Activation Link Sent",
        "A new activation link has been sent to your email."
      );
      setIsPopoverOpen(false);
      setShowResendActivation(false);
      router.refresh();
    } catch (error: unknown) {
      openNotification("error", "Request Failed", errorFormatter(error));
    } finally {
      resetCaptcha();
    }
  };

  const handleSubmit = async (values: IAccountActivationForm) => {
    try {
      const response = await mutateAsync({
        type: "verifyCode",
        cuid,
        token: values.token,
        firstName: values.firstName,
        lastName: values.lastName,
        consentDate: values.consentDate,
        email: "",
      });
      openNotification(
        "success",
        "Account Activated",
        response.msg || "Your account has been successfully activated."
      );
      setIsSuccess(true);
    } catch (error: any) {
      const msg = (
        error?.response?.data?.message ||
        error?.message ||
        ""
      ).toLowerCase();
      if (
        msg.includes("expired") ||
        msg.includes("invalid token") ||
        msg.includes("token") ||
        msg.includes("activation link")
      ) {
        setShowResendActivation(true);
      }
    }
  };

  return {
    form,
    isPending,
    handleSubmit,
    token,
    email,
    setEmail,
    emailError,
    isSuccess,
    isPopoverOpen,
    setIsPopoverOpen,
    showResendActivation,
    handleResendActivation,
    setEmailError,
    captchaWidget,
    isCaptchaReady,
  };
}

import { useForm } from "@mantine/form";
import { authService } from "@services/auth";
import { useCaptcha } from "@hooks/useCaptcha";
import { errorFormatter } from "@utils/helpers";
import { useMutation } from "@tanstack/react-query";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { ForgotPasswordSchema } from "@validations/auth.validations";

export interface ForgotPasswordForm {
  email: string;
}

export function useForgotPasswordLogic() {
  const { openNotification } = useNotification();
  const { captchaToken, captchaWidget, isCaptchaReady, resetCaptcha } =
    useCaptcha();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: ({ email, token }: { email: string; token?: string }) =>
      authService.forgotPassword(email, token),
  });

  const form = useForm<ForgotPasswordForm>({
    initialValues: {
      email: "",
    },
    validateInputOnChange: true,
    validate: zod4Resolver(ForgotPasswordSchema) as any,
  });

  const handleSubmit = async (values: ForgotPasswordForm) => {
    try {
      const response = await mutateAsync({
        email: values.email,
        token: captchaToken,
      });
      openNotification(
        "success",
        "Forgot password",
        response.msg || "Password reset link has been sent to your inbox."
      );
      form.reset();
    } catch (error: unknown) {
      openNotification(
        "error",
        "Forgot password process failed",
        errorFormatter(error)
      );
    } finally {
      resetCaptcha();
    }
  };

  return {
    form,
    isPending,
    handleSubmit,
    captchaWidget,
    isCaptchaReady,
  };
}

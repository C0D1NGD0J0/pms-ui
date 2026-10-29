import { useForm } from "@mantine/form";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { invitationService } from "@src/services/invite";
import { useErrorHandler, useNotification } from "@hooks/index";
import {
  IInvitationAcceptResponse,
  AccountSetupFormData,
} from "@src/interfaces/invitation.interface";
import {
  InvitationConsentValues,
  AccountSetupFormValues,
  accountSetupSchema,
} from "@src/validations/invitation.validations";

interface UseAccountSetupFormProps {
  inviteeEmail: string;
  invitationPersonalInfo?: {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
  };
  onSuccess: (accountData: IInvitationAcceptResponse) => void;
  onAccountSetupComplete: (formValues: AccountSetupFormValues) => void;
  token: string;
  cuid: string;
  onError?: (error: any) => void;
}

export function useAccountSetupForm({
  inviteeEmail,
  invitationPersonalInfo,
  onSuccess,
  onAccountSetupComplete,
  cuid,
  token,
}: UseAccountSetupFormProps) {
  const router = useRouter();
  const { handleError } = useErrorHandler();
  const { message, openNotification } = useNotification();

  const initialValues: AccountSetupFormValues = {
    password: "",
    confirmPassword: "",
    phoneNumber: invitationPersonalInfo?.phoneNumber ?? "",
    location: "",
    timeZone: "UTC",
    token,
    cuid,
    lang: "en",
    newsletterOptIn: false,
  };

  const form = useForm<AccountSetupFormValues>({
    initialValues,
    validateInputOnBlur: true,
    validateInputOnChange: true,
    validate: zod4Resolver(accountSetupSchema),
  });

  const setupAccountMutation = useMutation<
    IInvitationAcceptResponse,
    any,
    AccountSetupFormData
  >({
    mutationFn: async (data: AccountSetupFormData) => {
      return invitationService.acceptInvitation(data.cuid, data);
    },
    onError: (error: any) => {
      const errorResponse = handleError(error, { showFieldErrors: true });

      if (
        errorResponse &&
        "fieldErrors" in errorResponse &&
        errorResponse.fieldErrors
      ) {
        Object.entries(errorResponse.fieldErrors).forEach(([field, errors]) => {
          if (Array.isArray(errors) && errors.length > 0) {
            form.setFieldError(field, errors[0]);
          } else if (typeof errors === "string") {
            form.setFieldError(field, errors);
          }
        });
      } else {
        message.error(errorResponse?.message || "Account creation failed", {
          duration: 5,
        });
      }
    },
  });

  const declineAccountMutation = useMutation({
    mutationFn: async (data: { token: string; reason: string }) => {
      return invitationService.declineInvitation(cuid, data);
    },
    onError: (error: any) => {
      const errorResponse = handleError(error, { showFieldErrors: true });
      console.error("Failed to decline invitation:", error);
      openNotification(
        "error",
        "Failed to decline invitation.",
        errorResponse.message ||
          "Failed to decline invitation. Please try again."
      );
    },
  });

  // Step 2 → saves values and advances to consent step (no API call yet)
  const handleSubmit = async (values: AccountSetupFormValues) => {
    onAccountSetupComplete(values);
  };

  // Called from consent step with both account + consent values
  const submitWithConsent = async (
    accountValues: AccountSetupFormValues,
    consentValues: InvitationConsentValues
  ) => {
    const formData: AccountSetupFormData = {
      email: inviteeEmail,
      password: accountValues.password,
      confirmPassword: accountValues.confirmPassword,
      phoneNumber: accountValues.phoneNumber,
      location: accountValues.location,
      timeZone: accountValues.timeZone,
      lang: accountValues.lang,
      // Submitting the consent step is the agreement to the Terms and Privacy Policy
      termsAccepted: true,
      newsletterOptIn: accountValues.newsletterOptIn,
      token,
      cuid,
      firstName: consentValues.firstName,
      lastName: consentValues.lastName,
      consentDate: consentValues.consentDate,
    };
    const resp = await setupAccountMutation.mutateAsync(formData);

    if (resp.activeAccount) {
      message.success("Account created successfully!");
      onSuccess(resp);
    }
  };

  const handleFieldChange =
    (field: keyof AccountSetupFormValues) =>
    (event: React.ChangeEvent<HTMLInputElement> | string) => {
      if (typeof event === "string") {
        form.setFieldValue(field, event.trim());
      } else {
        const { value, type, checked } = event.target;
        form.setFieldValue(field, type === "checkbox" ? checked : value.trim());
      }

      if (form.errors[field]) {
        form.clearFieldError(field);
      }
    };

  const handleDropdownChange = (
    value: string,
    field: keyof AccountSetupFormValues
  ) => {
    form.setFieldValue(field, value);

    if (form.errors[field]) {
      form.clearFieldError(field);
    }
  };

  const declineInvitation = async (data: { token: string; reason: string }) => {
    const resp = await declineAccountMutation.mutateAsync(data);
    if (resp.success) {
      message.success("Invitation declined successfully.");
      router.push("/");
    }
  };

  return {
    isSubmitting: setupAccountMutation.isPending,
    isDeclineSubmitting: declineAccountMutation.isPending,
    handleSubmit: form.onSubmit(handleSubmit),
    touched: form.isTouched,
    isValid: form.isValid(),
    handleDropdownChange,
    values: form.values,
    errors: form.errors,
    handleFieldChange,
    declineInvitation,
    submitWithConsent,
  };
}

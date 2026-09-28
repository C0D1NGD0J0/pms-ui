import { useAuth } from "@store/index";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { propertyService } from "@services/property";
import { useNotification } from "@hooks/useNotification";
import { PropertyFormValues } from "@interfaces/property.interface";
import { getApiValidationErrors, getApiErrorMessage } from "@utils/helpers";

export function usePropertyCreateForm() {
  const router = useRouter();
  const { client } = useAuth();
  const { openNotification } = useNotification();
  const createPropertyMutation = useMutation({
    mutationFn: (data: PropertyFormValues) =>
      propertyService.createProperty(data.cuid ?? "", data),
    onSuccess: (response: any) => {
      openNotification(
        "success",
        "Property Created",
        "Your property has been created successfully."
      );
      const cuid = client?.cuid;
      const pid = response?.data?.data?.pid;
      if (cuid && pid) {
        router.push(`/properties/${cuid}/${pid}`);
      } else if (cuid) {
        router.push(`/properties/${cuid}`);
      }
    },
    onError: (error: any) => {
      const validationErrors = getApiValidationErrors(error);
      const description = validationErrors
        ? validationErrors.map((e) => `• ${e}`).join("\n")
        : getApiErrorMessage(
            error,
            "Failed to create property. Please try again."
          );

      openNotification("error", "Property Creation Failed", description);
    },
  });

  const handleSubmit = async (values: PropertyFormValues) => {
    try {
      const payload = {
        ...values,
        cuid: client?.cuid ?? "",
      };
      await createPropertyMutation.mutateAsync(payload);
    } catch {
      // Error already handled by mutation onError
    }
  };

  return {
    handleSubmit,
    error: createPropertyMutation.error,
    hasError: createPropertyMutation.isError,
    isSuccess: createPropertyMutation.isSuccess,
    successResponse: createPropertyMutation.data,
    isSubmitting: createPropertyMutation.isPending,
  };
}

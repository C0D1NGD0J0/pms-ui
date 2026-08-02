import { useAuth } from "@store/index";
import { useMutation } from "@tanstack/react-query";
import { propertyService } from "@services/property";
import { useNotification } from "@hooks/useNotification";
import { PropertyFormValues } from "@interfaces/property.interface";

export function usePropertyCreateForm() {
  const { client } = useAuth();
  const { openNotification } = useNotification();
  const createPropertyMutation = useMutation({
    mutationFn: (data: PropertyFormValues) =>
      propertyService.createProperty(data.cuid ?? "", data),
    onError: (error: any) => {
      openNotification(
        "error",
        "Property Creation Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to create property. Please try again."
      );
    },
  });

  const handleSubmit = async (values: PropertyFormValues) => {
    try {
      values.cuid = client?.cuid ?? "";
      await createPropertyMutation.mutateAsync(values);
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

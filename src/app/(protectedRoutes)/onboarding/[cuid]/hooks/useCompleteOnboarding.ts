"use client";

import { useRouter } from "next/navigation";
import { authService } from "@services/auth";
import { CURRENT_USER_QUERY_KEY } from "@utils/constants";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { OnboardingFormValues } from "@validations/auth.validations";

interface UseCompleteOnboardingOptions {
  onSuccess?: () => void;
}

export function useCompleteOnboarding(
  cuid: string,
  options?: UseCompleteOnboardingOptions
) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { mutate, isPending, error, isError } = useMutation({
    mutationFn: (data: OnboardingFormValues) =>
      authService.completeOnboarding(cuid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
      if (options?.onSuccess) {
        options.onSuccess();
      } else {
        router.replace(`/client/${cuid}/dashboard`);
      }
    },
  });

  return { submit: mutate, isSubmitting: isPending, error, isError };
}

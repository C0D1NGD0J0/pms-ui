"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { authService } from "@services/auth";
import { vendorService } from "@services/vendors";
import { useNotification } from "@hooks/useNotification";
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
  const { user } = useAuth();
  const { openNotification } = useNotification();

  const { mutate, isPending, error, isError } = useMutation({
    mutationFn: (data: OnboardingFormValues) =>
      authService.completeOnboarding(cuid, data),
    onSuccess: async (_, variables) => {
      const vuid = user?.vendorInfo?.vuid;
      if (vuid && variables.vendorAddress?.fullAddress) {
        try {
          await vendorService.updateVendor(cuid, vuid, {
            address: { fullAddress: variables.vendorAddress.fullAddress },
          });
        } catch {
          // Non-blocking — onboarding is complete; the address can be fixed in profile settings
          openNotification(
            "warning",
            "Business address not saved",
            "Your account is ready, but we couldn't save your business address. You can add it later in your profile settings."
          );
        }
      }
      queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
      if (options?.onSuccess) {
        options.onSuccess();
      } else {
        router.replace(`/dashboard/${cuid}`);
      }
    },
  });

  return { submit: mutate, isSubmitting: isPending, error, isError };
}

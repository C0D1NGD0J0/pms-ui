import { paymentService } from "@services/payment";
import { useMutation } from "@tanstack/react-query";
import { getApiErrorMessage } from "@utils/helpers";
import { useExternalLink } from "@hooks/useExternalLink";
import { useNotification } from "@hooks/useNotification";

export function usePaymentSetup(cuid: string) {
  const { openNotification } = useNotification();
  const { openExternal, ExternalLinkModal } = useExternalLink();

  const createAccountMutation = useMutation({
    mutationFn: (data: { email: string; country: string }) =>
      paymentService.createConnectAccount(cuid, data),
    onError: (error: any) => {
      openNotification(
        "error",
        "Setup Failed",
        getApiErrorMessage(error, "Failed to setup payment processing")
      );
    },
  });

  const onboardingLinkMutation = useMutation({
    mutationFn: () => paymentService.getOnboardingLink(cuid),
    onError: (error: any) => {
      openNotification(
        "error",
        "Verification Failed",
        getApiErrorMessage(error, "Failed to get onboarding link")
      );
    },
  });

  const accountUpdateLinkMutation = useMutation({
    mutationFn: () => paymentService.getAccountUpdateLink(cuid),
    onError: (error: any) => {
      openNotification(
        "error",
        "Update Failed",
        getApiErrorMessage(error, "Failed to get account update link")
      );
    },
  });

  const dashboardLinkMutation = useMutation({
    mutationFn: () => paymentService.getDashboardLink(cuid),
    onError: (error: any) => {
      openNotification(
        "error",
        "Dashboard Error",
        getApiErrorMessage(error, "Failed to get dashboard link")
      );
    },
  });

  const handleEnablePayments = async (email: string, country: string) => {
    await createAccountMutation.mutateAsync({ email, country });
    const link = await onboardingLinkMutation.mutateAsync();
    window.location.href = link.data.url;
  };

  const handleCompleteKYC = async () => {
    const link = await onboardingLinkMutation.mutateAsync();
    window.location.href = link.data.url;
  };

  const handleUpdateAccount = async () => {
    const link = await accountUpdateLinkMutation.mutateAsync();
    window.location.href = link.data.url;
  };

  const handleViewDashboard = async () => {
    const result = await dashboardLinkMutation.mutateAsync();
    openExternal(result.data.url);
  };

  const isLoading =
    createAccountMutation.isPending || onboardingLinkMutation.isPending;

  return {
    handleEnablePayments,
    handleCompleteKYC,
    handleUpdateAccount,
    handleViewDashboard,
    isLoading,
    isUpdating: accountUpdateLinkMutation.isPending,
    isViewingDashboard: dashboardLinkMutation.isPending,
    ExternalLinkModal,
  };
}

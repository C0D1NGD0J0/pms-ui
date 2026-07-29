import { paymentService } from "@services/payment";
import { useMutation } from "@tanstack/react-query";
import { useExternalLink } from "@hooks/useExternalLink";
import { useNotification } from "@hooks/useNotification";

export function usePaymentSetup(cuid: string) {
  const { openNotification } = useNotification();
  const { openExternal, ExternalLinkModal } = useExternalLink();

  const createAccountMutation = useMutation({
    mutationFn: (data: { email: string; country: string }) =>
      paymentService.createConnectAccount(cuid, data),
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to setup payment processing";
      openNotification("error", "Setup Failed", msg);
    },
  });

  const onboardingLinkMutation = useMutation({
    mutationFn: () => paymentService.getOnboardingLink(cuid),
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to get onboarding link";
      openNotification("error", "Verification Failed", msg);
    },
  });

  const accountUpdateLinkMutation = useMutation({
    mutationFn: () => paymentService.getAccountUpdateLink(cuid),
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to get account update link";
      openNotification("error", "Update Failed", msg);
    },
  });

  const dashboardLinkMutation = useMutation({
    mutationFn: () => paymentService.getDashboardLink(cuid),
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to get dashboard link";
      openNotification("error", "Dashboard Error", msg);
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

import { useMemo } from "react";
import { userService } from "@services/users";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { PAYMENT_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { SelectOptionGroup } from "@components/FormElements";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

export const useCreatePaymentTab = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { data: leasesData } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getActiveLeases(cuid),
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, {
        filter: { status: "active" },
        pagination: { page: 1, limit: 100 },
      }),
    enabled: !!cuid,
  });

  const { data: tenantsData } = useQuery({
    queryKey: PAYMENT_QUERY_KEYS.getActiveTenants(cuid, { page: 1, limit: 100 }),
    queryFn: () =>
      userService.getTenants(cuid, { status: "active", page: 1, limit: 100 }),
    enabled: !!cuid,
  });

  const leases: any[] = Array.isArray(leasesData)
    ? leasesData
    : (leasesData as any)?.data || [];

  const tenants: any[] = Array.isArray(tenantsData)
    ? tenantsData
    : (tenantsData as any)?.data || [];

  const groupedOptions: SelectOptionGroup[] = useMemo(() => {
    const groups: SelectOptionGroup[] = [];
    if (leases.length > 0) {
      groups.push({
        label: "Active Leases",
        options: leases.map((lease: any) => ({
          label: `${lease.tenant?.fullName || lease.tenantName || "Unknown"} — ${lease.property?.name || "Unknown Property"}`,
          value: `lease:${lease.luid}`,
        })),
      });
    }
    if (tenants.length > 0) {
      groups.push({
        label: "Tenants",
        options: tenants.map((tenant: any) => ({
          label: tenant.fullName || `${tenant.firstName} ${tenant.lastName}`,
          value: `tenant:${tenant.uid}`,
        })),
      });
    }
    return groups;
  }, [leases, tenants]);

  const { mutate: createPayment, isPending: isCreating } = useMutation({
    mutationFn: (data: any) => paymentService.createRentPayment(cuid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPayments(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: PAYMENT_QUERY_KEYS.getPaymentStats(cuid),
      });
      openNotification(
        "success",
        "Payment Request Created",
        "The payment request has been created and sent to the tenant."
      );
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to create payment request. Please try again.";
      openNotification("error", "Payment Request Failed", msg);
    },
  });

  return { groupedOptions, leases, createPayment, isCreating };
};

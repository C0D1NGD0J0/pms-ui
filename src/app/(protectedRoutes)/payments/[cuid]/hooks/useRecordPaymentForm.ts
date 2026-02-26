import { useForm } from "@mantine/form";
import { userService } from "@services/users";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { zodResolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { SearchableSelectGroup } from "@components/FormElements";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  defaultRecordManualPaymentValues,
  RecordManualPaymentFormValues,
  recordManualPaymentSchema,
} from "@validations/payment.validations";

export const useRecordPaymentForm = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const form = useForm<RecordManualPaymentFormValues>({
    initialValues: defaultRecordManualPaymentValues as RecordManualPaymentFormValues,
    validate: zodResolver(recordManualPaymentSchema),
  });

  // Fetch leases
  const { data: leasesData } = useQuery({
    queryKey: ["active-leases", cuid],
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, {
        filter: { status: "active" },
        pagination: { page: 1, limit: 100 },
      }),
    enabled: !!cuid,
  });

  // Fetch tenants
  const { data: tenantsData } = useQuery({
    queryKey: ["tenants", cuid],
    queryFn: () =>
      userService.getTenants(cuid, {
        status: "active",
        page: 1,
        limit: 100,
      }),
    enabled: !!cuid,
  });

  const leases: any[] = Array.isArray(leasesData) ? leasesData : (leasesData as any)?.data || [];
  const tenants: any[] = Array.isArray(tenantsData) ? tenantsData : (tenantsData as any)?.data || [];

  // Build grouped options
  const groupedOptions: SearchableSelectGroup[] = [];
  if (leases.length > 0) {
    groupedOptions.push({
      label: "Active Leases",
      options: leases.map((lease: any) => ({
        label: `${lease.tenant?.fullName || lease.tenantName || "Unknown"} — ${lease.property?.name || "Unknown Property"}`,
        value: `lease:${lease.luid}`,
      })),
    });
  }
  if (tenants.length > 0) {
    groupedOptions.push({
      label: "Tenants",
      options: tenants.map((tenant: any) => ({
        label: tenant.fullName || `${tenant.firstName} ${tenant.lastName}`,
        value: `tenant:${tenant.uid}`,
      })),
    });
  }

  // Server-side search
  const handleSearch = async (query: string): Promise<SearchableSelectGroup[]> => {
    try {
      const [leasesResult, tenantsResult] = await Promise.all([
        leaseService.getFilteredLeases(cuid, {
          filter: { status: "active", search: query },
          pagination: { page: 1, limit: 20 },
        }),
        userService.getTenants(cuid, {
          status: "active",
          search: query,
          page: 1,
          limit: 20,
        }),
      ]);

      const searchLeases: any[] = Array.isArray(leasesResult) ? leasesResult : (leasesResult as any)?.data || [];
      const searchTenants: any[] = Array.isArray(tenantsResult) ? tenantsResult : (tenantsResult as any)?.data || [];

      const groups: SearchableSelectGroup[] = [];

      if (searchLeases.length > 0) {
        groups.push({
          label: "Active Leases",
          options: searchLeases.map((lease: any) => ({
            label: `${lease.tenant?.fullName || lease.tenantName || "Unknown"} — ${lease.property?.name || "Unknown Property"}`,
            value: `lease:${lease.luid}`,
          })),
        });
      }

      if (searchTenants.length > 0) {
        groups.push({
          label: "Tenants",
          options: searchTenants.map((tenant: any) => ({
            label: tenant.fullName || `${tenant.firstName} ${tenant.lastName}`,
            value: `tenant:${tenant.uid}`,
          })),
        });
      }

      return groups;
    } catch (error) {
      console.error("Search error:", error);
      return [];
    }
  };

  // Record payment mutation
  const { mutate: recordPayment, isPending: isRecording } = useMutation({
    mutationFn: (formData: FormData) =>
      paymentService.recordManualPayment(cuid, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/payments", cuid] });
      queryClient.invalidateQueries({ queryKey: ["/payments/${cuid}/stats", cuid] });
      openNotification(
        "success",
        "Payment Recorded",
        "Payment has been recorded successfully"
      );
      form.reset();
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || "Failed to record payment";
      openNotification("error", "Error", errorMessage);
    },
  });

  const handleSubmit = (values: RecordManualPaymentFormValues) => {
    const formData = new FormData();

    const [type, id] = values.leaseOrTenant.split(":");
    if (type === "lease") {
      formData.append("leaseId", id);
      const lease = leases.find((l) => l.luid === id);
      if (lease?.tenant?.uid) {
        formData.append("tenantId", lease.tenant.uid);
      }
    } else if (type === "tenant") {
      formData.append("tenantId", id);
    }

    formData.append("paymentType", values.paymentType);
    formData.append("paymentMethod", values.paymentMethod);
    formData.append("amount", values.amount.toString());
    formData.append("paidAt", values.paidAt);

    if (values.month) formData.append("month", values.month);
    if (values.year) formData.append("year", values.year);
    if (values.description) formData.append("description", values.description);
    if (values.receiptFile) formData.append("receiptFile", values.receiptFile);

    recordPayment(formData);
  };

  return {
    form,
    groupedOptions,
    handleSearch,
    handleSubmit,
    isRecording,
    leases,
  };
};

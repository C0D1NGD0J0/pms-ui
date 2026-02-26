import { useForm } from "@mantine/form";
import { userService } from "@services/users";
import { leaseService } from "@services/lease";
import { paymentService } from "@services/payment";
import { zodResolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { SearchableSelectGroup } from "@components/FormElements";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  defaultCreatePaymentValues,
  CreatePaymentFormValues,
  createPaymentSchema,
} from "@validations/payment.validations";

export const useCreatePaymentForm = (cuid: string) => {
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const form = useForm<CreatePaymentFormValues>({
    initialValues: defaultCreatePaymentValues as CreatePaymentFormValues,
    validate: zodResolver(createPaymentSchema),
  });

  const { data: leasesData } = useQuery({
    queryKey: ["active-leases", cuid],
    queryFn: () =>
      leaseService.getFilteredLeases(cuid, {
        filter: { status: "active" },
        pagination: { page: 1, limit: 100 },
      }),
    enabled: !!cuid,
  });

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

  const leases: any[] = Array.isArray(leasesData)
    ? leasesData
    : (leasesData as any)?.data || [];
  const tenants: any[] = Array.isArray(tenantsData)
    ? tenantsData
    : (tenantsData as any)?.data || [];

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
  const handleSearch = async (
    query: string
  ): Promise<SearchableSelectGroup[]> => {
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

      const searchLeases: any[] = Array.isArray(leasesResult)
        ? leasesResult
        : (leasesResult as any)?.data || [];
      const searchTenants: any[] = Array.isArray(tenantsResult)
        ? tenantsResult
        : (tenantsResult as any)?.data || [];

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

  // Create payment mutation
  const { mutate: createPayment, isPending: isCreating } = useMutation({
    mutationFn: (data: any) => paymentService.createRentPayment(cuid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments", cuid] });
      queryClient.invalidateQueries({ queryKey: ["payment-stats", cuid] });
      openNotification(
        "success",
        "Payment Request Created",
        "Payment request has been created and sent to the tenant"
      );
      form.reset();
    },
    onError: (error: any) => {
      const errorMessage =
        error.response?.data?.message || "Failed to create payment request";
      openNotification("error", "Error", errorMessage);
    },
  });

  const handleSubmit = (values: CreatePaymentFormValues) => {
    const [type, id] = values.leaseOrTenant.split(":");

    const payload: any = {
      paymentType: values.paymentType,
      dueDate: values.dueDate,
    };

    if (type === "lease") {
      payload.leaseId = id;
      const lease = leases.find((l) => l.luid === id);
      if (lease?.tenant?.uid) {
        payload.tenantId = lease.tenant.uid;
      }
    } else if (type === "tenant") {
      payload.tenantId = id;
    }

    if (values.month) payload.month = parseInt(values.month);
    if (values.year) payload.year = parseInt(values.year);
    if (values.daysLate) payload.daysLate = parseInt(values.daysLate);
    if (values.notes) payload.notes = values.notes;

    createPayment(payload);
  };

  return {
    form,
    groupedOptions,
    handleSearch,
    handleSubmit,
    isCreating,
    leases,
  };
};

"use client";

import { TourId } from "@src/tours";
import { useForm } from "@mantine/form";
import { useTour } from "@hooks/useTour";
import { getApiErrorMessage } from "@utils/helpers";
import { guestPassService } from "@services/guestPass";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { useCallback, useState, useMemo, use } from "react";
import { GuestPassStatus } from "@interfaces/guestPass.interface";
import type { IGuestPass } from "@interfaces/guestPass.interface";
import { useTenantActiveLease } from "@hooks/useTenantActiveLease";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import type { CreateGuestPassFormValues } from "@validations/guestPass.validations";
import {
  invalidateGuestPassQueries,
  useRevokeGuestPass,
} from "@hooks/useRevokeGuestPass";
import {
  defaultGuestPassValues,
  createGuestPassSchema,
} from "@validations/guestPass.validations";

const GP_QUERY_KEYS = {
  myPasses: (cuid: string, filters?: Record<string, unknown>) =>
    filters ? [`/guest-passes/${cuid}`, filters] : [`/guest-passes/${cuid}`],
  stats: (cuid: string) => [`/guest-passes/${cuid}/stats`],
};

interface UseGuestRequestsLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useGuestRequestsLogic({ params }: UseGuestRequestsLogicParams) {
  const { cuid, uid } = use(params);
  const { openNotification } = useNotification();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();
  const isPendingDeactivation = user?.client?.pendingDeactivation ?? false;

  const { activeLease: tenantLease } = useTenantActiveLease(cuid, uid);
  const activeLease = tenantLease ?? null;

  // ── State ───────────────────────────────────────────────────────────────────
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [createdPass, setCreatedPass] = useState<IGuestPass | null>(null);

  // ── Queries ─────────────────────────────────────────────────────────────────
  const filters = useMemo(
    () => ({
      ...(statusFilter ? { status: statusFilter } : {}),
    }),
    [statusFilter]
  );

  const { data: passesData, isLoading } = useQuery({
    queryKey: GP_QUERY_KEYS.myPasses(cuid, filters),
    queryFn: () => guestPassService.getMyPasses(cuid, filters as any),
    enabled: !!cuid,
  });

  const { data: statsData } = useQuery({
    queryKey: GP_QUERY_KEYS.stats(cuid),
    queryFn: () => guestPassService.getStats(cuid),
    enabled: !!cuid,
  });

  const passes: IGuestPass[] = passesData?.data?.passes ?? [];
  const stats = statsData?.data ?? {
    active: 0,
    pending: 0,
    used: 0,
    expired: 0,
    revoked: 0,
    unacknowledged: 0,
    total: 0,
  };

  // ── Client-side search filter ───────────────────────────────────────────────
  const filteredPasses = useMemo(() => {
    if (!searchQuery) return passes;
    const q = searchQuery.toLowerCase();
    return passes.filter(
      (p) =>
        p.visitorInfo.name.toLowerCase().includes(q) ||
        p.purpose?.toLowerCase().includes(q)
    );
  }, [passes, searchQuery]);

  const hasActiveFilters = !!statusFilter || !!searchQuery;

  // ── Form ────────────────────────────────────────────────────────────────────
  const form = useForm<CreateGuestPassFormValues>({
    validate: zod4Resolver(createGuestPassSchema),
    initialValues: defaultGuestPassValues,
    validateInputOnBlur: true,
  });

  // ── Mutations ───────────────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: (values: CreateGuestPassFormValues) =>
      guestPassService.createPass(cuid, {
        propertyId: activeLease?.property?.pid ?? "",
        unitId: activeLease?.unitPuid || undefined,
        hostName: user?.displayName || user?.fullname || "Tenant",
        ...values,
      }),
    onSuccess: (result) => {
      setCreatedPass(result.data);
      setIsCreateModalOpen(false);
      setIsSuccessModalOpen(true);
      form.reset();
      invalidateGuestPassQueries(queryClient, cuid);
      openNotification(
        "success",
        "Guest Pass Created",
        result.message || "Access code generated and sent to visitor"
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Error",
        getApiErrorMessage(error, "Failed to create guest pass")
      );
    },
  });

  const revoke = useRevokeGuestPass(cuid);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleStatusFilter = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setStatusFilter(e.target.value);
    },
    []
  );

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  const handleClearFilters = useCallback(() => {
    setStatusFilter("");
    setSearchQuery("");
  }, []);

  const handleOpenCreateModal = useCallback(() => {
    if (isPendingDeactivation) {
      openNotification(
        "error",
        "Account Restricted",
        "Guest passes are unavailable while your account deactivation is pending."
      );
      return;
    }
    if (!activeLease) {
      openNotification(
        "error",
        "No Active Lease",
        "You need an active lease to create a guest pass."
      );
      return;
    }
    form.reset();
    setIsCreateModalOpen(true);
  }, [form, activeLease, isPendingDeactivation, openNotification]);

  const handleCloseCreateModal = useCallback(() => {
    form.reset();
    setIsCreateModalOpen(false);
  }, [form]);

  const handleSubmitPass = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (form.validate().hasErrors) return;
      createMutation.mutate(form.values);
    },
    [form, createMutation]
  );

  const handleCloseSuccessModal = useCallback(() => {
    setIsSuccessModalOpen(false);
    setCreatedPass(null);
  }, []);

  const statusOptions = [
    { value: GuestPassStatus.ACTIVE, label: "Active" },
    { value: GuestPassStatus.USED, label: "Used" },
    { value: GuestPassStatus.EXPIRED, label: "Expired" },
    { value: GuestPassStatus.REVOKED, label: "Revoked" },
  ];

  useTour(TourId.TENANT_GUEST_PASSES, { waitForSelector: ".page-header" });

  return {
    cuid,
    uid,
    stats,
    filteredPasses,
    isLoading,
    statusFilter,
    searchQuery,
    hasActiveFilters,
    statusOptions,
    isCreateModalOpen,
    isSuccessModalOpen,
    createdPass,
    isSubmitting: createMutation.isPending,
    form,
    handleStatusFilter,
    handleSearch,
    handleClearFilters,
    handleOpenCreateModal,
    handleCloseCreateModal,
    handleSubmitPass,
    handleCloseSuccessModal,
    handleRevoke: revoke.handleRevoke,
    revokeTarget: revoke.revokeTarget,
    isRevoking: revoke.isRevoking,
    handleCloseRevoke: revoke.handleCloseRevoke,
    handleConfirmRevoke: revoke.handleConfirmRevoke,
    isPendingDeactivation,
  };
}

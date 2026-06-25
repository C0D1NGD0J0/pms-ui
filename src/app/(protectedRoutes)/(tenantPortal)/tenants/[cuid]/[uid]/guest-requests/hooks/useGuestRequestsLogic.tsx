"use client";

import { useForm } from "@mantine/form";
import { guestPassService } from "@services/guestPass";
import { zodResolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { useCallback, useState, useMemo, use } from "react";
import { GuestPassStatus } from "@interfaces/guestPass.interface";
import type { IGuestPass } from "@interfaces/guestPass.interface";
import type { CreateGuestPassFormValues } from "@validations/guestPass.validations";
import {
  defaultGuestPassValues,
  createGuestPassSchema,
} from "@validations/guestPass.validations";

import {
  mockGuestPasses,
  mockTenantStats,
} from "../../../../../../../../data/mockGuestPasses";

interface UseGuestRequestsLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useGuestRequestsLogic({ params }: UseGuestRequestsLogicParams) {
  const { cuid, uid } = use(params);
  const { openNotification } = useNotification();

  // ── State ───────────────────────────────────────────────────────────────────
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [createdPass, setCreatedPass] = useState<IGuestPass | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Mock Data ───────────────────────────────────────────────────────────────
  const tenantPasses = useMemo(
    () => mockGuestPasses.filter((p) => p.createdBy === "user-tenant-1"),
    []
  );

  const stats = mockTenantStats;

  // ── Filtered Data ───────────────────────────────────────────────────────────
  const filteredPasses = useMemo(() => {
    let result = tenantPasses;

    if (statusFilter) {
      result = result.filter((p) => p.status === statusFilter);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.visitorName.toLowerCase().includes(q) ||
          p.purpose?.toLowerCase().includes(q)
      );
    }

    return result;
  }, [tenantPasses, statusFilter, searchQuery]);

  const hasActiveFilters = !!statusFilter || !!searchQuery;

  // ── Form ────────────────────────────────────────────────────────────────────
  const form = useForm<CreateGuestPassFormValues>({
    validate: zodResolver(createGuestPassSchema),
    initialValues: defaultGuestPassValues,
    validateInputOnBlur: true,
  });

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
    form.reset();
    setIsCreateModalOpen(true);
  }, [form]);

  const handleCloseCreateModal = useCallback(() => {
    form.reset();
    setIsCreateModalOpen(false);
  }, [form]);

  const handleSubmitPass = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (form.validate().hasErrors) return;

      setIsSubmitting(true);
      try {
        const result = await guestPassService.createPass(cuid, {
          propertyId: "prop1",
          hostName: "Jane Smith",
          hostPhone: "+1 (555) 987-6543",
          ...form.values,
        });

        setCreatedPass(result.data);
        setIsCreateModalOpen(false);
        setIsSuccessModalOpen(true);
        form.reset();
        openNotification(
          "success",
          "Guest Pass Created",
          result.message || "Access code generated and sent to visitor"
        );
      } catch (error: unknown) {
        const err = error as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        openNotification(
          "error",
          "Error",
          err?.response?.data?.message ||
            err?.message ||
            "Failed to create guest pass"
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [cuid, form, openNotification]
  );

  const handleCloseSuccessModal = useCallback(() => {
    setIsSuccessModalOpen(false);
    setCreatedPass(null);
  }, []);

  const handleRevoke = useCallback(
    async (gpuid: string) => {
      try {
        await guestPassService.revokePass(cuid, gpuid);
        openNotification(
          "success",
          "Pass Revoked",
          "Guest pass has been revoked successfully"
        );
      } catch (error: unknown) {
        const err = error as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        openNotification(
          "error",
          "Error",
          err?.response?.data?.message ||
            err?.message ||
            "Failed to revoke pass"
        );
      }
    },
    [cuid, openNotification]
  );

  // ── Status options ──────────────────────────────────────────────────────────
  const statusOptions = [
    { value: GuestPassStatus.ACTIVE, label: "Active" },
    { value: GuestPassStatus.USED, label: "Used" },
    { value: GuestPassStatus.EXPIRED, label: "Expired" },
    { value: GuestPassStatus.REVOKED, label: "Revoked" },
  ];

  return {
    cuid,
    uid,
    stats,
    filteredPasses,
    isLoading: false,
    statusFilter,
    searchQuery,
    hasActiveFilters,
    statusOptions,
    isCreateModalOpen,
    isSuccessModalOpen,
    createdPass,
    isSubmitting,
    form,
    handleStatusFilter,
    handleSearch,
    handleClearFilters,
    handleOpenCreateModal,
    handleCloseCreateModal,
    handleSubmitPass,
    handleCloseSuccessModal,
    handleRevoke,
  };
}

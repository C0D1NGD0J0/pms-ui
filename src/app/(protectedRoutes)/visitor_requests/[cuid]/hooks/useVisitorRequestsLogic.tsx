"use client";

import { useForm } from "@mantine/form";
import { guestPassService } from "@services/guestPass";
import { zodResolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { useCallback, useState, useMemo, use } from "react";
import { GuestPassStatus } from "@interfaces/guestPass.interface";
import type { IGuestPass } from "@interfaces/guestPass.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import type { CreateGuestPassAdminFormValues } from "@validations/guestPass.validations";
import {
  defaultGuestPassAdminValues,
  createGuestPassAdminSchema,
} from "@validations/guestPass.validations";

import {
  getMockExpectedToday,
  mockUnitsByProperty,
  mockSecurityStats,
  mockGuestPasses,
  mockAdminStats,
  mockProperties,
} from "../../../../../data/mockGuestPasses";

interface UseVisitorRequestsLogicParams {
  params: Promise<{ cuid: string }>;
}

export function useVisitorRequestsLogic({
  params,
}: UseVisitorRequestsLogicParams) {
  const { cuid } = use(params);
  const { openNotification } = useNotification();
  const permissions = useUnifiedPermissions();

  const isSecurityStaff =
    permissions.isStaff &&
    permissions.inDepartment(["security"]);
  const isAdminOrManager = permissions.isAdmin || permissions.isManager;

  // ── State ───────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState("allPasses");
  const [statusFilter, setStatusFilter] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [createdPass, setCreatedPass] = useState<IGuestPass | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPass, setSelectedPass] = useState<IGuestPass | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Code validation state
  const [codeDigits, setCodeDigits] = useState(["", "", "", "", "", ""]);
  const [validationPropertyId, setValidationPropertyId] = useState("");
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    pass?: IGuestPass;
    reason?: string;
  } | null>(null);
  const [entryNotes, setEntryNotes] = useState("");
  const [isValidating, setIsValidating] = useState(false);

  // Acknowledge state
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(
    new Set()
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Collapsed property groups (admin view)
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    new Set()
  );

  // ── Data ────────────────────────────────────────────────────────────────────
  const stats = isSecurityStaff ? mockSecurityStats : mockAdminStats;
  const expectedVisitors = useMemo(() => getMockExpectedToday(), []);

  const allPasses = useMemo(() => {
    let result = [...mockGuestPasses];

    if (statusFilter) {
      result = result.filter((p) => p.status === statusFilter);
    }

    if (propertyFilter) {
      result = result.filter((p) => p.propertyId === propertyFilter);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.visitorName.toLowerCase().includes(q) ||
          p.hostName.toLowerCase().includes(q) ||
          p.purpose?.toLowerCase().includes(q)
      );
    }

    return result;
  }, [statusFilter, propertyFilter, searchQuery]);

  // Group passes by property for admin view
  const passesByProperty = useMemo(() => {
    const grouped: Record<
      string,
      { name: string; passes: IGuestPass[]; activeCount: number }
    > = {};

    allPasses.forEach((pass) => {
      const propId = pass.propertyId;
      const propName = pass.property?.name || propId;
      if (!grouped[propId]) {
        grouped[propId] = { name: propName, passes: [], activeCount: 0 };
      }
      grouped[propId].passes.push(pass);
      if (pass.status === GuestPassStatus.ACTIVE) {
        grouped[propId].activeCount++;
      }
    });

    return grouped;
  }, [allPasses]);

  const hasActiveFilters = !!statusFilter || !!propertyFilter || !!searchQuery;

  // ── Form (admin create) ─────────────────────────────────────────────────────
  const form = useForm<CreateGuestPassAdminFormValues>({
    validate: zodResolver(createGuestPassAdminSchema),
    initialValues: defaultGuestPassAdminValues,
    validateInputOnBlur: true,
  });

  const unitOptions = useMemo(
    () => mockUnitsByProperty[form.values.propertyId] || [],
    [form.values.propertyId]
  );

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleStatusFilter = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setStatusFilter(e.target.value);
    },
    []
  );

  const handlePropertyFilter = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setPropertyFilter(e.target.value);
    },
    []
  );

  const handleSearch = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearchQuery(e.target.value);
    },
    []
  );

  const handleClearFilters = useCallback(() => {
    setStatusFilter("");
    setPropertyFilter("");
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
        const result = await guestPassService.createPass(cuid, form.values);
        setCreatedPass(result.data);
        setIsCreateModalOpen(false);
        setIsSuccessModalOpen(true);
        form.reset();
        openNotification(
          "success",
          "Guest Pass Created",
          result.message || "Access code generated and sent"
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
          "Guest pass has been revoked"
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

  const handleViewDetail = useCallback((pass: IGuestPass) => {
    setSelectedPass(pass);
    setIsDetailOpen(true);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setIsDetailOpen(false);
    setSelectedPass(null);
  }, []);

  // ── Code Validation ─────────────────────────────────────────────────────────
  const handleCodeDigitChange = useCallback(
    (index: number, value: string) => {
      if (value.length > 1) return;
      if (value && !/^\d$/.test(value)) return;

      const newDigits = [...codeDigits];
      newDigits[index] = value;
      setCodeDigits(newDigits);
      setValidationResult(null);

      // Auto-focus next input
      if (value && index < 5) {
        const nextInput = document.getElementById(`otp-${index + 1}`);
        nextInput?.focus();
      }
    },
    [codeDigits]
  );

  const handleCodeKeyDown = useCallback(
    (index: number, e: React.KeyboardEvent) => {
      if (e.key === "Backspace" && !codeDigits[index] && index > 0) {
        const prevInput = document.getElementById(`otp-${index - 1}`);
        prevInput?.focus();
      }
    },
    [codeDigits]
  );

  const handleValidateCode = useCallback(async () => {
    const code = codeDigits.join("");
    if (code.length !== 6) return;

    setIsValidating(true);
    try {
      const result = await guestPassService.validateCode(cuid, {
        code,
        propertyId: validationPropertyId || "prop1",
      });
      setValidationResult(result.data);
    } catch (error: unknown) {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Error",
        err?.response?.data?.message || err?.message || "Validation failed"
      );
    } finally {
      setIsValidating(false);
    }
  }, [cuid, codeDigits, validationPropertyId, openNotification]);

  const handleConfirmEntry = useCallback(async () => {
    if (!validationResult?.pass) return;
    openNotification("success", "Entry Confirmed", "Visitor entry recorded");
    setValidationResult(null);
    setCodeDigits(["", "", "", "", "", ""]);
    setEntryNotes("");
  }, [validationResult, openNotification]);

  const handleDismissValidation = useCallback(() => {
    setValidationResult(null);
    setCodeDigits(["", "", "", "", "", ""]);
    setEntryNotes("");
  }, []);

  // ── Acknowledge ─────────────────────────────────────────────────────────────
  const handleAcknowledge = useCallback(
    async (gpuid: string) => {
      try {
        await guestPassService.acknowledgePass(cuid, gpuid);
        setAcknowledgedIds((prev) => new Set(prev).add(gpuid));
        openNotification("success", "Acknowledged", "Pass acknowledged");
      } catch (error: unknown) {
        const err = error as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        openNotification(
          "error",
          "Error",
          err?.response?.data?.message || err?.message || "Failed to acknowledge"
        );
      }
    },
    [cuid, openNotification]
  );

  const handleBulkAcknowledge = useCallback(async () => {
    if (selectedIds.length === 0) return;
    try {
      await guestPassService.bulkAcknowledge(cuid, selectedIds);
      setAcknowledgedIds((prev) => {
        const next = new Set(prev);
        selectedIds.forEach((id) => next.add(id));
        return next;
      });
      setSelectedIds([]);
      openNotification(
        "success",
        "Bulk Acknowledged",
        `${selectedIds.length} passes acknowledged`
      );
    } catch (error: unknown) {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      openNotification(
        "error",
        "Error",
        err?.response?.data?.message || err?.message || "Failed to acknowledge"
      );
    }
  }, [cuid, selectedIds, openNotification]);

  const handleToggleSelect = useCallback(
    (gpuid: string) => {
      setSelectedIds((prev) =>
        prev.includes(gpuid)
          ? prev.filter((id) => id !== gpuid)
          : [...prev, gpuid]
      );
    },
    []
  );

  const handleToggleGroup = useCallback((propertyId: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(propertyId)) {
        next.delete(propertyId);
      } else {
        next.add(propertyId);
      }
      return next;
    });
  }, []);

  // ── Status options ──────────────────────────────────────────────────────────
  const statusOptions = [
    { value: GuestPassStatus.ACTIVE, label: "Active" },
    { value: GuestPassStatus.PENDING, label: "Pending" },
    { value: GuestPassStatus.USED, label: "Used" },
    { value: GuestPassStatus.EXPIRED, label: "Expired" },
    { value: GuestPassStatus.REVOKED, label: "Revoked" },
  ];

  const propertyOptions = mockProperties;

  return {
    cuid,
    isSecurityStaff,
    isAdminOrManager,
    stats,
    allPasses,
    expectedVisitors,
    passesByProperty,
    isLoading: false,
    activeTab,
    setActiveTab,
    statusFilter,
    propertyFilter,
    searchQuery,
    hasActiveFilters,
    statusOptions,
    propertyOptions,
    unitOptions,
    isCreateModalOpen,
    isSuccessModalOpen,
    createdPass,
    isSubmitting,
    form,
    selectedPass,
    isDetailOpen,
    codeDigits,
    validationPropertyId,
    validationResult,
    entryNotes,
    isValidating,
    acknowledgedIds,
    selectedIds,
    collapsedGroups,
    handleStatusFilter,
    handlePropertyFilter,
    handleSearch,
    handleClearFilters,
    handleOpenCreateModal,
    handleCloseCreateModal,
    handleSubmitPass,
    handleCloseSuccessModal,
    handleRevoke,
    handleViewDetail,
    handleCloseDetail,
    handleCodeDigitChange,
    handleCodeKeyDown,
    handleValidateCode,
    handleConfirmEntry,
    handleDismissValidation,
    setValidationPropertyId,
    setEntryNotes,
    handleAcknowledge,
    handleBulkAcknowledge,
    handleToggleSelect,
    handleToggleGroup,
  };
}

"use client";

import { TourId } from "@src/tours";
import { useForm } from "@mantine/form";
import { useTour } from "@hooks/useTour";
import { getApiErrorMessage } from "@utils/helpers";
import { propertyService } from "@services/property";
import { guestPassService } from "@services/guestPass";
import { zodResolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { useCallback, useState, useMemo, use } from "react";
import { GuestPassStatus } from "@interfaces/guestPass.interface";
import type { IGuestPass } from "@interfaces/guestPass.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import type { CreateGuestPassAdminFormValues } from "@validations/guestPass.validations";
import {
  useQueryClient,
  useMutation,
  useQueries,
  useQuery,
} from "@tanstack/react-query";
import {
  defaultGuestPassAdminValues,
  createGuestPassAdminSchema,
} from "@validations/guestPass.validations";
import {
  getGuestPassPropertyKey,
  getGuestPassHostName,
  getGuestPassProperty,
} from "@utils/guestPassHelpers";

const GP_QUERY_KEYS = {
  allPasses: (cuid: string, filters?: Record<string, unknown>) =>
    filters
      ? [`/guest-passes/${cuid}/all`, filters]
      : [`/guest-passes/${cuid}/all`],
  expected: (cuid: string) => [`/guest-passes/${cuid}/expected`],
  stats: (cuid: string) => [`/guest-passes/${cuid}/stats`],
  detail: (cuid: string) => [`/guest-passes/${cuid}/detail`],
};

interface UseVisitorRequestsLogicParams {
  params: Promise<{ cuid: string }>;
}

export function useVisitorRequestsLogic({
  params,
}: UseVisitorRequestsLogicParams) {
  const { cuid } = use(params);
  const { openNotification } = useNotification();
  const queryClient = useQueryClient();
  const permissions = useUnifiedPermissions();

  const isSecurityStaff =
    permissions.isStaff && permissions.inDepartment(["security"]);
  const isAdminOrManager = permissions.isAdmin || permissions.isManager;

  // ── State ───────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState("allPasses");
  const [statusFilter, setStatusFilter] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [createdPass, setCreatedPass] = useState<IGuestPass | null>(null);
  const [selectedPass, setSelectedPass] = useState<IGuestPass | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<IGuestPass | null>(null);

  // Code validation state
  const [codeDigits, setCodeDigits] = useState(["", "", "", "", "", ""]);
  const [validationPropertyId, setValidationPropertyId] = useState("");
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    pass?: IGuestPass;
    reason?: string;
  } | null>(null);
  const [entryNotes, setEntryNotes] = useState("");

  // Acknowledge state
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(
    new Set()
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    new Set()
  );

  // ── Queries ─────────────────────────────────────────────────────────────────
  const filters = useMemo(
    () => ({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(propertyFilter ? { propertyId: propertyFilter } : {}),
    }),
    [statusFilter, propertyFilter]
  );

  const [passesQuery, expectedQuery, statsQuery] = useQueries({
    queries: [
      {
        queryKey: GP_QUERY_KEYS.allPasses(cuid, filters),
        queryFn: () => guestPassService.getMyPasses(cuid, filters as any),
        enabled: !!cuid,
      },
      {
        queryKey: GP_QUERY_KEYS.expected(cuid),
        queryFn: () => guestPassService.getExpectedVisitors(cuid),
        enabled: !!cuid,
      },
      {
        queryKey: GP_QUERY_KEYS.stats(cuid),
        queryFn: () => guestPassService.getStats(cuid),
        enabled: !!cuid,
      },
    ],
  });

  const allPasses: IGuestPass[] = useMemo(() => {
    const passes = passesQuery.data?.data?.passes ?? [];
    if (!searchQuery) return passes;
    const q = searchQuery.toLowerCase();
    return passes.filter(
      (p) =>
        p.visitorInfo.name.toLowerCase().includes(q) ||
        getGuestPassHostName(p).toLowerCase().includes(q) ||
        p.purpose?.toLowerCase().includes(q)
    );
  }, [passesQuery.data, searchQuery]);

  const expectedVisitors: IGuestPass[] = expectedQuery.data?.data?.passes ?? [];

  const stats = statsQuery.data?.data ?? {
    active: 0,
    pending: 0,
    used: 0,
    expired: 0,
    revoked: 0,
    unacknowledged: 0,
    total: 0,
  };

  // Group passes by property for admin view
  const passesByProperty = useMemo(() => {
    const grouped: Record<
      string,
      { name: string; passes: IGuestPass[]; activeCount: number }
    > = {};
    allPasses.forEach((pass) => {
      const propId = getGuestPassPropertyKey(pass);
      const propName = getGuestPassProperty(pass)?.name || propId;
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

  // Fetch properties for admin create form dropdowns
  const { data: propertiesData } = useQuery({
    queryKey: ["guest-pass-properties", cuid],
    queryFn: () => propertyService.getClientProperties(cuid),
    enabled:
      !!cuid && isCreateModalOpen && (isAdminOrManager || !isSecurityStaff),
    staleTime: 5 * 60 * 1000,
  });

  const propertyOptions = useMemo(
    () =>
      ((propertiesData as any)?.items ?? []).map((p: any) => ({
        value: p.pid || p._id,
        label: p.name,
      })),
    [propertiesData]
  );

  const unitOptions = useMemo(() => {
    if (!form.values.propertyId) return [];
    const property = ((propertiesData as any)?.items ?? []).find(
      (p: any) => (p.pid || p._id) === form.values.propertyId
    );
    if (!property?.units) return [];
    return property.units.map((u: any) => ({
      value: u.puid || u._id,
      label: u.unitNumber,
    }));
  }, [form.values.propertyId, propertiesData]);

  // ── Mutations ───────────────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: (values: CreateGuestPassAdminFormValues) =>
      guestPassService.createPass(cuid, values),
    onSuccess: (result) => {
      setCreatedPass(result.data);
      setIsCreateModalOpen(false);
      setIsSuccessModalOpen(true);
      form.reset();
      queryClient.invalidateQueries({
        queryKey: GP_QUERY_KEYS.allPasses(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: GP_QUERY_KEYS.expected(cuid),
      });
      queryClient.invalidateQueries({ queryKey: GP_QUERY_KEYS.stats(cuid) });
      openNotification(
        "success",
        "Guest Pass Created",
        result.message || "Access code generated and sent"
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

  const revokeMutation = useMutation({
    mutationFn: ({ vpuid, reason }: { vpuid: string; reason?: string }) =>
      guestPassService.revokePass(cuid, vpuid, reason),
    onSuccess: () => {
      setRevokeTarget(null);
      queryClient.invalidateQueries({
        queryKey: GP_QUERY_KEYS.allPasses(cuid),
      });
      queryClient.invalidateQueries({
        queryKey: GP_QUERY_KEYS.expected(cuid),
      });
      queryClient.invalidateQueries({ queryKey: GP_QUERY_KEYS.stats(cuid) });
      queryClient.invalidateQueries({
        queryKey: GP_QUERY_KEYS.detail(cuid),
      });
      openNotification(
        "success",
        "Pass Revoked",
        "Guest pass has been revoked"
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Error",
        getApiErrorMessage(error, "Failed to revoke pass")
      );
    },
  });

  const validateMutation = useMutation({
    mutationFn: (data: { code: string; propertyId: string }) =>
      guestPassService.validateCode(cuid, data),
    onSuccess: (result) => {
      setValidationResult(result.data);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Error",
        getApiErrorMessage(error, "Validation failed")
      );
    },
  });

  const acknowledgeMutation = useMutation({
    mutationFn: (vpuid: string) =>
      guestPassService.acknowledgePass(cuid, vpuid),
    onSuccess: (_result, vpuid) => {
      setAcknowledgedIds((prev) => new Set(prev).add(vpuid));
      queryClient.invalidateQueries({
        queryKey: GP_QUERY_KEYS.expected(cuid),
      });
      queryClient.invalidateQueries({ queryKey: GP_QUERY_KEYS.stats(cuid) });
      openNotification("success", "Acknowledged", "Pass acknowledged");
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Error",
        getApiErrorMessage(error, "Failed to acknowledge")
      );
    },
  });

  const bulkAckMutation = useMutation({
    mutationFn: (passIds: string[]) =>
      guestPassService.bulkAcknowledge(cuid, passIds),
    onSuccess: (_result, passIds) => {
      setAcknowledgedIds((prev) => {
        const next = new Set(prev);
        passIds.forEach((id) => next.add(id));
        return next;
      });
      setSelectedIds([]);
      queryClient.invalidateQueries({
        queryKey: GP_QUERY_KEYS.expected(cuid),
      });
      queryClient.invalidateQueries({ queryKey: GP_QUERY_KEYS.stats(cuid) });
      openNotification(
        "success",
        "Bulk Acknowledged",
        `${passIds.length} passes acknowledged`
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Error",
        getApiErrorMessage(error, "Failed to acknowledge")
      );
    },
  });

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

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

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
      createMutation.mutate(form.values);
    },
    [form, createMutation]
  );

  const handleCloseSuccessModal = useCallback(() => {
    setIsSuccessModalOpen(false);
    setCreatedPass(null);
  }, []);

  const handleRevoke = useCallback((pass: IGuestPass) => {
    setRevokeTarget(pass);
  }, []);

  const handleCloseRevoke = useCallback(() => {
    setRevokeTarget(null);
  }, []);

  const handleConfirmRevoke = useCallback(
    (reason?: string) => {
      if (!revokeTarget) return;
      revokeMutation.mutate({ vpuid: revokeTarget.vpuid, reason });
    },
    [revokeTarget, revokeMutation]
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

  const handleValidateCode = useCallback(() => {
    const code = codeDigits.join("");
    if (code.length !== 6) return;
    validateMutation.mutate({
      code,
      propertyId: validationPropertyId || "",
    });
  }, [codeDigits, validationPropertyId, validateMutation]);

  const handleConfirmEntry = useCallback(() => {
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
    (vpuid: string) => {
      acknowledgeMutation.mutate(vpuid);
    },
    [acknowledgeMutation]
  );

  const handleBulkAcknowledge = useCallback(() => {
    if (selectedIds.length === 0) return;
    bulkAckMutation.mutate(selectedIds);
  }, [selectedIds, bulkAckMutation]);

  const handleToggleSelect = useCallback((vpuid: string) => {
    setSelectedIds((prev) =>
      prev.includes(vpuid)
        ? prev.filter((id) => id !== vpuid)
        : [...prev, vpuid]
    );
  }, []);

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

  const statusOptions = [
    { value: GuestPassStatus.ACTIVE, label: "Active" },
    { value: GuestPassStatus.PENDING, label: "Pending" },
    { value: GuestPassStatus.USED, label: "Used" },
    { value: GuestPassStatus.EXPIRED, label: "Expired" },
    { value: GuestPassStatus.REVOKED, label: "Revoked" },
  ];

  useTour(TourId.VISITOR_REQUESTS, { waitForSelector: ".page-header" });

  return {
    cuid,
    isSecurityStaff,
    isAdminOrManager,
    stats,
    allPasses,
    expectedVisitors,
    passesByProperty,
    isLoading: passesQuery.isLoading,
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
    isSubmitting: createMutation.isPending,
    form,
    selectedPass,
    isDetailOpen,
    codeDigits,
    validationPropertyId,
    validationResult,
    entryNotes,
    isValidating: validateMutation.isPending,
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
    revokeTarget,
    isRevoking: revokeMutation.isPending,
    handleCloseRevoke,
    handleConfirmRevoke,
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

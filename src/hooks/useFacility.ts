"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useEvent } from "@hooks/event/useEvent";
import { expenseService } from "@services/expense";
import { getApiErrorMessage } from "@utils/helpers";
import { facilityService } from "@services/facility";
import { formatCurrency } from "@utils/currencyMapper";
import { useNotification } from "@hooks/useNotification";
import { EventTypes } from "@services/events/eventSystem";
import { CURRENT_USER_QUERY_KEY, FACILITY_QUERY_KEYS } from "@utils/constants";
import { EXPENSE_QUERY_KEYS } from "@app/(protectedRoutes)/payments/[cuid]/hooks/useExpenses";
import {
  useQueryClient,
  QueryClient,
  useMutation,
  useQuery,
} from "@tanstack/react-query";
import type {
  PropertyFacilitySettingsPayload,
  FacilityMeterReadingsPayload,
  FacilityOwnerBillingPayload,
  FacilityUnitChargesPayload,
  FacilityWalletTarget,
  FacilitySettleResult,
} from "@interfaces/facility.interface";

const invalidateFacilityQueries = (queryClient: QueryClient, cuid: string) =>
  queryClient.invalidateQueries({
    predicate: (query) =>
      String(query.queryKey[0]).startsWith(`/facility/${cuid}/`),
  });

// Each mounted facility query subscribes, so one event would otherwise refetch once per query
const pendingRefreshes = new Set<string>();

/** Every balance change on the server sends a `facility` SSE refresh. */
const useFacilityLiveRefresh = (cuid: string) => {
  const queryClient = useQueryClient();
  useEvent(EventTypes.FACILITY_UPDATED, () => {
    if (pendingRefreshes.has(cuid)) return;
    pendingRefreshes.add(cuid);
    queueMicrotask(() => {
      pendingRefreshes.delete(cuid);
      invalidateFacilityQueries(queryClient, cuid);
    });
  });
};

// ── Queries ─────────────────────────────────────────────────────────────────

export function useClientFacility(cuid: string, enabled = true) {
  useFacilityLiveRefresh(cuid);
  return useQuery({
    queryKey: FACILITY_QUERY_KEYS.getClientSummary(cuid),
    queryFn: async () => (await facilityService.getClientSummary(cuid)).data,
    enabled: !!cuid && enabled,
  });
}

export function usePropertyFacility(cuid: string, pid: string, enabled = true) {
  useFacilityLiveRefresh(cuid);
  return useQuery({
    queryKey: FACILITY_QUERY_KEYS.getPropertySummary(cuid, pid),
    queryFn: async () =>
      (await facilityService.getPropertySummary(cuid, pid)).data,
    enabled: !!cuid && !!pid && enabled,
  });
}

export function useLeaseFacilityAccount(
  cuid: string,
  luid: string,
  page = 1,
  enabled = true
) {
  useFacilityLiveRefresh(cuid);
  return useQuery({
    queryKey: FACILITY_QUERY_KEYS.getLeaseAccount(cuid, luid, page),
    queryFn: async () =>
      (await facilityService.getLeaseAccount(cuid, luid, page)).data,
    enabled: !!cuid && !!luid && enabled,
  });
}

export function useLeaseFacilitySummary(
  cuid: string,
  luid: string,
  enabled = true
) {
  return useQuery({
    queryKey: FACILITY_QUERY_KEYS.getLeaseSummary(cuid, luid),
    queryFn: async () =>
      (await facilityService.getLeaseSummary(cuid, luid)).data,
    enabled: !!cuid && !!luid && enabled,
  });
}

/** The logged-in unit owner's units (property details + wallet balance). */
export function useMyOwnedUnits(cuid: string, enabled = true) {
  useFacilityLiveRefresh(cuid);
  return useQuery({
    queryKey: FACILITY_QUERY_KEYS.getMyOwnedUnits(cuid),
    queryFn: async () => (await facilityService.getMyOwnedUnits(cuid)).data,
    enabled: !!cuid && enabled,
  });
}

/**
 * Which of the owner's units the page is showing. Most owners have one unit; with several,
 * pages show a unit picker built from `unitOptions`.
 */
export function useOwnedUnitPicker(
  cuid: string,
  enabled = true,
  // Paged callers reset their page here, so switching units never shows a stale page
  onUnitChange?: () => void
) {
  const { data: units = [], isLoading } = useMyOwnedUnits(cuid, enabled);
  const [chosenPuid, setChosenPuid] = useState("");
  const selectedUnit =
    units.find((unit) => unit.puid === chosenPuid) ?? units[0];

  const selectUnit = (puid: string) => {
    setChosenPuid(puid);
    onUnitChange?.();
  };

  return {
    units,
    isLoading,
    selectedUnit,
    selectedPuid: selectedUnit?.puid ?? "",
    selectUnit,
    unitOptions: units.map((unit) => ({
      value: unit.puid,
      label: [unit.property.name, unit.unitNumber].filter(Boolean).join(" · "),
    })),
  };
}

export function useOwnerFacilityAccount(
  cuid: string,
  puid: string,
  page = 1,
  enabled = true
) {
  useFacilityLiveRefresh(cuid);
  return useQuery({
    queryKey: FACILITY_QUERY_KEYS.getOwnerAccount(cuid, puid, page),
    queryFn: async () =>
      (await facilityService.getOwnerAccount(cuid, puid, page)).data,
    enabled: !!cuid && !!puid && enabled,
  });
}

export function useOwnerFacilitySummary(
  cuid: string,
  puid: string,
  enabled = true
) {
  return useQuery({
    queryKey: FACILITY_QUERY_KEYS.getOwnerSummary(cuid, puid),
    queryFn: async () =>
      (await facilityService.getOwnerSummary(cuid, puid)).data,
    enabled: !!cuid && !!puid && enabled,
  });
}

export function useFacilityChargeRounds(
  cuid: string,
  pid: string,
  enabled = true
) {
  return useQuery({
    queryKey: FACILITY_QUERY_KEYS.getChargeRounds(cuid, pid),
    queryFn: async () =>
      (await facilityService.listChargeRounds(cuid, pid)).data,
    enabled: !!cuid && !!pid && enabled,
  });
}

/** A property's recent expenses, to link a charge round to the cost it passes on. */
export function usePropertyExpenses(cuid: string, pid: string, enabled = true) {
  const filters = { pid, limit: 50 };
  return useQuery({
    queryKey: EXPENSE_QUERY_KEYS.list(cuid, filters),
    queryFn: async () =>
      (await expenseService.listExpenses(cuid, filters)).data?.items ?? [],
    enabled: !!cuid && !!pid && enabled,
  });
}

export function useFacilityMeterSheet(
  cuid: string,
  pid: string,
  itemKey: string
) {
  return useQuery({
    queryKey: FACILITY_QUERY_KEYS.getMeterSheet(cuid, pid, itemKey),
    queryFn: async () =>
      (await facilityService.getMeterSheet(cuid, pid, itemKey)).data,
    enabled: !!cuid && !!pid && !!itemKey,
    // Readings change only when someone saves a round, which refetches this
    staleTime: 60 * 1000,
  });
}

// ── Mutations ───────────────────────────────────────────────────────────────

const useFacilityMutation = <TInput, TResult>(
  cuid: string,
  mutationFn: (input: TInput) => Promise<TResult>,
  messages: {
    success: string | ((result: TResult) => string);
    failure: string;
  },
  onSuccess?: (result: TResult) => void
) => {
  const t = useTranslations("facility");
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  return useMutation({
    mutationFn,
    onSuccess: (result) => {
      invalidateFacilityQueries(queryClient, cuid);
      openNotification(
        "success",
        t("notifications.savedTitle"),
        typeof messages.success === "function"
          ? messages.success(result)
          : messages.success
      );
      onSuccess?.(result);
    },
    onError: (error: any) => {
      openNotification(
        "error",
        t("notifications.failedTitle"),
        getApiErrorMessage(error, messages.failure)
      );
    },
  });
};

export function useUpdateFacilitySettings(
  cuid: string,
  pid: string,
  onSuccess?: () => void
) {
  const t = useTranslations("facility");
  return useFacilityMutation(
    cuid,
    (data: PropertyFacilitySettingsPayload) =>
      facilityService.updatePropertySettings(cuid, pid, data),
    {
      success: t("notifications.settingsSaved"),
      failure: t("notifications.settingsFailed"),
    },
    onSuccess
  );
}

/** Saves a new charge round, or replaces one being edited (same batchId). */
export function useSaveFacilityChargeRound(
  cuid: string,
  pid: string,
  onSuccess?: () => void
) {
  const t = useTranslations("facility");
  return useFacilityMutation(
    cuid,
    ({
      batchId,
      ...data
    }: FacilityUnitChargesPayload & { batchId?: string }) =>
      batchId
        ? facilityService.replaceChargeRound(cuid, pid, batchId, data)
        : facilityService.chargeUnits(cuid, pid, data),
    {
      success: t("notifications.chargesSaved"),
      failure: t("notifications.chargesFailed"),
    },
    onSuccess
  );
}

export function useDeleteFacilityChargeRound(cuid: string, pid: string) {
  const t = useTranslations("facility");
  return useFacilityMutation(
    cuid,
    (batchId: string) => facilityService.deleteChargeRound(cuid, pid, batchId),
    {
      success: t("notifications.roundDeleted"),
      failure: t("notifications.roundDeleteFailed"),
    }
  );
}

/** Nudges one tenant or owner to top up; the property is passed per wallet. */
export function useSendFacilityReminder(cuid: string) {
  const t = useTranslations("facility");
  return useFacilityMutation(
    cuid,
    ({ pid, accountId }: { pid: string; accountId: string }) =>
      facilityService.sendTopUpReminder(cuid, pid, accountId),
    {
      success: t("notifications.reminderSent"),
      failure: t("notifications.reminderFailed"),
    }
  );
}

export function useRecordFacilityMeterReadings(
  cuid: string,
  pid: string,
  onSuccess?: () => void
) {
  const t = useTranslations("facility");
  return useFacilityMutation(
    cuid,
    (data: FacilityMeterReadingsPayload) =>
      facilityService.recordMeterReadings(cuid, pid, data),
    {
      success: t("notifications.readingsSaved"),
      failure: t("notifications.readingsFailed"),
    },
    onSuccess
  );
}

export function useAdjustFacilityBalance(
  cuid: string,
  wallet: FacilityWalletTarget,
  onSuccess?: () => void
) {
  const t = useTranslations("facility");
  return useFacilityMutation(
    cuid,
    (data: { amountInCents: number; reason: string }) =>
      facilityService.adjustBalance(cuid, wallet, data),
    {
      success: t("notifications.adjustmentSaved"),
      failure: t("notifications.adjustmentFailed"),
    },
    onSuccess
  );
}

/** Pass the wallet's currency when settling, so the message never formats in a placeholder. */
export function useSettleFacilityWallet(
  cuid: string,
  wallet: FacilityWalletTarget,
  onSuccess?: () => void
) {
  const t = useTranslations("facility");
  return useFacilityMutation(
    cuid,
    async (currency: string) => ({
      ...(await facilityService.settleWallet(cuid, wallet)).data,
      currency,
    }),
    {
      success: (result: FacilitySettleResult & { currency: string }) =>
        t(`notifications.settle.${result.action}`, {
          amount: formatCurrency(result.amountInCents, result.currency),
        }),
      failure: t("notifications.settleFailed"),
    },
    onSuccess
  );
}

/** AI reads one meter photo; nothing is charged until the round is saved. */
export function useScanFacilityMeter(cuid: string, pid: string) {
  const t = useTranslations("facility");
  const { openNotification } = useNotification();
  return useMutation({
    mutationFn: async (input: {
      accountId: string;
      itemKey: string;
      photo: File;
    }) => (await facilityService.scanMeter(cuid, pid, input)).data,
    onError: (error: any) => {
      openNotification(
        "warning",
        t("readings.scanFailedTitle"),
        getApiErrorMessage(error, t("readings.scanFailedMessage"))
      );
    },
  });
}

// ── Outside unit owners (staff unit page) ────────────────────────────────────

/** The unit's owner and billing settings; works before billing is switched on. */
export function useUnitOwner(cuid: string, puid: string, enabled = true) {
  useFacilityLiveRefresh(cuid);
  return useQuery({
    queryKey: FACILITY_QUERY_KEYS.getUnitOwner(cuid, puid),
    queryFn: async () => (await facilityService.getUnitOwner(cuid, puid)).data,
    enabled: !!cuid && !!puid && enabled,
  });
}

export function useUpdateOwnerBilling(
  cuid: string,
  puid: string,
  onSuccess?: () => void
) {
  const t = useTranslations("facility");
  return useFacilityMutation(
    cuid,
    (data: FacilityOwnerBillingPayload) =>
      facilityService.updateOwnerBilling(cuid, puid, data),
    {
      success: t("owner.billingSaved"),
      failure: t("owner.billingFailed"),
    },
    onSuccess
  );
}

/**
 * The PM's facility on/off. Also refreshes the current user, whose
 * `client.facilityWalletEnabled` decides which facility menus and tabs show.
 */
export function useUpdateFacilityClientSetting(cuid: string) {
  const t = useTranslations("facility");
  const queryClient = useQueryClient();
  return useFacilityMutation(
    cuid,
    (enabled: boolean) => facilityService.updateClientSetting(cuid, enabled),
    {
      success: t("clientSetting.saved"),
      failure: t("clientSetting.failed"),
    },
    () => queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY })
  );
}

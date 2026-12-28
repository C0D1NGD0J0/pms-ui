import { useTranslations } from "next-intl";
import { useDebounce } from "@hooks/useDebounce";
import { vendorService } from "@services/vendors";
import { paymentService } from "@services/payment";
import { getApiErrorMessage } from "@utils/helpers";
import { CURRENT_USER_QUERY_KEY } from "@src/utils";
import { useNotification } from "@hooks/useNotification";
import { ENTITLEMENTS_USAGE_QUERY_KEY } from "@hooks/useEntitlementsUsage";
import type { IPayoutBankAccountInput } from "@interfaces/payment.interface";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";

export const PAYOUT_ACCOUNT_QUERY_KEYS = {
  account: (cuid: string, vuid?: string) => [
    `/payments/${cuid}/payout-account`,
    vuid ?? null,
  ],
  banks: (cuid: string, vuid?: string) => [
    `/payments/${cuid}/payout-account/banks`,
    vuid ?? null,
  ],
  resolve: (
    cuid: string,
    bankCode: string,
    accountNumber: string,
    vuid?: string
  ) => [
    `/payments/${cuid}/payout-account/banks/resolve`,
    bankCode,
    accountNumber,
    vuid ?? null,
  ],
};

/**
 * The same bank-account screens serve landlords (their payout account) and vendors of
 * Nigerian clients (where the client pays them). A vuid switches to the vendor endpoints.
 */
const payoutApi = (cuid: string, vuid?: string) =>
  vuid
    ? {
        getAccount: () => vendorService.getPayoutAccount(cuid, vuid),
        listBanks: () => vendorService.listPayoutBanks(cuid, vuid),
        resolve: (values: IPayoutBankAccountInput) =>
          vendorService.resolvePayoutBankAccount(cuid, vuid, values),
        add: (values: IPayoutBankAccountInput) =>
          vendorService.addPayoutBankAccount(cuid, vuid, values),
        change: (values: IPayoutBankAccountInput) =>
          vendorService.changePayoutBankAccount(cuid, vuid, values),
      }
    : {
        getAccount: () => paymentService.getPayoutAccount(cuid),
        listBanks: () => paymentService.listPayoutBanks(cuid),
        resolve: (values: IPayoutBankAccountInput) =>
          paymentService.resolvePayoutBankAccount(cuid, values),
        add: (values: IPayoutBankAccountInput) =>
          paymentService.addPayoutBankAccount(cuid, values),
        change: (values: IPayoutBankAccountInput) =>
          paymentService.changePayoutBankAccount(cuid, values),
      };

const ACCOUNT_NUMBER_PATTERN = /^\d{10}$/;

/** Shared with queryClient.fetchQuery so one-off provider checks reuse the cached answer. */
export const payoutAccountQueryOptions = (cuid: string, vuid?: string) => ({
  queryKey: PAYOUT_ACCOUNT_QUERY_KEYS.account(cuid, vuid),
  queryFn: () => payoutApi(cuid, vuid).getAccount(),
  staleTime: 60 * 1000,
});

/** Which payout setup the account uses (stripe | paystack) and what is set up. */
export function usePayoutAccount(cuid: string, enabled = true, vuid?: string) {
  const { data, isLoading, error } = useQuery({
    ...payoutAccountQueryOptions(cuid, vuid),
    enabled: !!cuid && enabled,
    throwOnError: false,
  });

  return {
    provider: data?.data?.provider ?? null,
    account: data?.data?.account ?? null,
    isLoading: enabled && isLoading,
    error,
  };
}

/** Nigerian banks for the payout form; the API caches the list for a day. */
export function usePayoutBanks(cuid: string, enabled: boolean, vuid?: string) {
  const { data, isLoading } = useQuery({
    queryKey: PAYOUT_ACCOUNT_QUERY_KEYS.banks(cuid, vuid),
    queryFn: () => payoutApi(cuid, vuid).listBanks(),
    enabled: !!cuid && enabled,
    staleTime: 60 * 60 * 1000,
    throwOnError: false,
  });

  const bankOptions = (data?.data ?? []).map((bank) => ({
    value: bank.code,
    label: bank.name,
  }));
  return { bankOptions, isLoading };
}

/**
 * Looks up the account holder's name once a bank is chosen and 10 digits are typed, after a
 * short pause. Re-checks when either the bank or the number changes.
 */
export function useResolvedAccountName(
  cuid: string,
  bankCode: string,
  accountNumber: string,
  vuid?: string
) {
  const t = useTranslations("payments.payoutAccount");
  const debouncedBankCode = useDebounce(bankCode, 500);
  const debouncedAccountNumber = useDebounce(accountNumber, 500);
  const isComplete =
    !!debouncedBankCode && ACCOUNT_NUMBER_PATTERN.test(debouncedAccountNumber);
  const isCurrent =
    debouncedBankCode === bankCode && debouncedAccountNumber === accountNumber;

  const { data, isFetching, error } = useQuery({
    queryKey: PAYOUT_ACCOUNT_QUERY_KEYS.resolve(
      cuid,
      debouncedBankCode,
      debouncedAccountNumber,
      vuid
    ),
    queryFn: () =>
      payoutApi(cuid, vuid).resolve({
        bankCode: debouncedBankCode,
        accountNumber: debouncedAccountNumber,
      }),
    enabled: !!cuid && isComplete,
    staleTime: 10 * 60 * 1000,
    retry: false,
    throwOnError: false,
  });

  const isWaitingForPause =
    !isCurrent && !!bankCode && ACCOUNT_NUMBER_PATTERN.test(accountNumber);

  return {
    // Only trust a name for exactly what is on screen now
    accountName:
      isCurrent && isComplete ? (data?.data?.accountName ?? null) : null,
    isChecking: isFetching || isWaitingForPause,
    errorMessage:
      isCurrent && isComplete && error
        ? getApiErrorMessage(error, t("verifyFailed"))
        : null,
  };
}

/** Add or change the payout bank account. */
export function useSavePayoutBankAccount(cuid: string, vuid?: string) {
  const t = useTranslations("payments.payoutAccount");
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();

  const { mutate, isPending } = useMutation({
    mutationFn: ({
      isChange,
      values,
    }: {
      isChange: boolean;
      values: IPayoutBankAccountInput;
      onSaved?: () => void;
    }) =>
      isChange
        ? payoutApi(cuid, vuid).change(values)
        : payoutApi(cuid, vuid).add(values),
    onSuccess: async (result, { isChange, onSaved }) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: PAYOUT_ACCOUNT_QUERY_KEYS.account(cuid, vuid),
        }),
        queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY }),
        // On Paystack, saving the bank account verifies the account: clear the banner
        queryClient.invalidateQueries({
          queryKey: [ENTITLEMENTS_USAGE_QUERY_KEY, cuid],
        }),
      ]);
      openNotification(
        "success",
        isChange ? t("changed") : t("added"),
        result?.message ?? t("savedMessage")
      );
      onSaved?.();
    },
    onError: (error: any) => {
      openNotification(
        "error",
        t("saveFailed"),
        getApiErrorMessage(error, t("saveFailedDesc"))
      );
    },
  });

  return { saveBankAccount: mutate, isSaving: isPending };
}

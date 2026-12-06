"use client";

import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { formatDate } from "@utils/dateFormatter";
import React, { useEffect, useState } from "react";
import { zod4Resolver } from "mantine-form-zod-resolver";
import type { IPayoutAccountDetails } from "@interfaces/payment.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
  Select,
} from "@components/FormElements";
import {
  PayoutBankAccountFormValues,
  payoutBankAccountSchema,
} from "@validations/payment.validations";
import {
  useSavePayoutBankAccount,
  useResolvedAccountName,
  usePayoutBanks,
} from "@hooks/usePayoutBankAccount";

interface PayoutBankAccountSectionProps {
  cuid: string;
  account: IPayoutAccountDetails | null;
  /** Set for a vendor's own bank account (vendor portal); the landlord's otherwise */
  vuid?: string;
}

const EMPTY_VALUES: PayoutBankAccountFormValues = {
  bankCode: "",
  accountNumber: "",
};

/**
 * Nigerian accounts: the bank account rent settles into. Added once, changed here; the account
 * holder's name is checked with the bank before saving.
 */
export const PayoutBankAccountSection: React.FC<
  PayoutBankAccountSectionProps
> = ({ cuid, account, vuid }) => {
  const t = useTranslations("payments.payoutAccount");
  const bank = account?.bank ?? null;
  const [isEditing, setIsEditing] = useState(!bank);
  useEffect(() => {
    if (!bank) setIsEditing(true);
  }, [bank]);

  const form = useForm<PayoutBankAccountFormValues>({
    initialValues: EMPTY_VALUES,
    validate: zod4Resolver(payoutBankAccountSchema),
  });
  const { bankCode, accountNumber } = form.values;

  const isVendor = !!vuid;
  const { bankOptions, isLoading: isLoadingBanks } = usePayoutBanks(
    cuid,
    isEditing,
    vuid
  );
  const { accountName, isChecking, errorMessage } = useResolvedAccountName(
    cuid,
    bankCode,
    accountNumber,
    vuid
  );
  const { saveBankAccount, isSaving } = useSavePayoutBankAccount(cuid, vuid);

  const isChange = !!bank;
  const canSave = !!accountName && !isChecking && !isSaving;

  const closeForm = () => {
    form.setValues(EMPTY_VALUES);
    form.resetTouched();
    if (bank) setIsEditing(false);
  };

  const handleSave = () => {
    if (form.validate().hasErrors || !accountName) return;
    saveBankAccount({ isChange, values: form.values, onSaved: closeForm });
  };

  const accountNumberError =
    (form.errors.accountNumber as string) || errorMessage || "";

  return (
    <div className="section">
      <h5 className="section__title">{t("sectionTitle")}</h5>
      <div className="settings-card">
        <div className="settings-card__body">
          <h4 className="settings-card__title">
            {t(isVendor ? "vendorTitle" : "title")}
          </h4>
          <p className="settings-card__subtitle">
            {t(isVendor ? "vendorDescription" : "description")}
          </p>

          {bank && (
            <>
              <div className="kv-row">
                <span className="label">{t("bank")}</span>
                <span className="value">{bank.bankName}</span>
              </div>
              <div className="kv-row">
                <span className="label">{t("accountName")}</span>
                <span className="value">{bank.accountName}</span>
              </div>
              <div className="kv-row">
                <span className="label">{t("accountNumber")}</span>
                <span className="value">••••{bank.accountNumberLast4}</span>
              </div>
              {account?.onboardedAt && (
                <div className="kv-row">
                  <span className="label">{t("addedOn")}</span>
                  <span className="value">
                    {formatDate(account.onboardedAt, {
                      displayFormat: "full",
                    })}
                  </span>
                </div>
              )}
              <div className="kv-row">
                <span className="label">{t("status")}</span>
                <span className="value">
                  <span
                    className={`status-badge ${account?.payoutsEnabled ? "active" : "warning"}`}
                  >
                    {/* The daily status sync turns payouts off when the payout account is paused */}
                    {account?.payoutsEnabled ? t("active") : t("inactive")}
                  </span>
                </span>
              </div>
              {!account?.payoutsEnabled && (
                <p className="settings-card__hint settings-card__hint--warning">
                  {t("inactiveHint")}
                </p>
              )}
            </>
          )}

          {bank && !isEditing && (
            <div className="settings-card__footer">
              <Button
                label={t("change")}
                className="btn-outline"
                onClick={() => setIsEditing(true)}
                icon={<Icon name="bx-edit-alt" />}
              />
            </div>
          )}

          {isEditing && (
            <div className="resource-form">
              <div className="form-row-2">
                <FormField
                  error={{
                    msg: (form.errors.bankCode as string) ?? "",
                    touched:
                      form.isTouched("bankCode") || !!form.errors.bankCode,
                  }}
                >
                  <FormLabel htmlFor="bankCode" label={t("bank")} required />
                  <Select
                    id="bankCode"
                    name="bankCode"
                    value={bankCode}
                    options={bankOptions}
                    placeholder={t("bankPlaceholder")}
                    searchable
                    searchPlaceholder={t("searchBanks")}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                      form.setFieldValue("bankCode", e.target.value)
                    }
                    disabled={isSaving || isLoadingBanks}
                  />
                </FormField>
                <FormField
                  error={{
                    msg: accountNumberError,
                    touched:
                      form.isTouched("accountNumber") || !!accountNumberError,
                  }}
                >
                  <FormLabel
                    htmlFor="accountNumber"
                    label={t("accountNumber")}
                    required
                  />
                  <FormInput
                    id="accountNumber"
                    name="accountNumber"
                    value={accountNumber}
                    maxLength={10}
                    onChange={(e) =>
                      form.setFieldValue(
                        "accountNumber",
                        e.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    disabled={isSaving}
                    hasError={!!accountNumberError}
                  />
                  <small className="field-hint">{t("accountNumberHint")}</small>
                </FormField>
              </div>

              {isChecking && (
                <p className="settings-card__hint">{t("checking")}</p>
              )}
              {accountName && !isChecking && (
                <>
                  <div className="kv-row">
                    <span className="label">{t("accountName")}</span>
                    <span className="value">{accountName}</span>
                  </div>
                  <p className="settings-card__hint">{t("confirmName")}</p>
                </>
              )}

              {isChange && (
                <div className="settings-card__info-row">
                  <Icon name="bx-info-circle" />
                  <p className="settings-card__hint settings-card__hint--warning settings-card__hint--flush">
                    {t(isVendor ? "vendorChangeHint" : "managersNotified")}
                  </p>
                </div>
              )}

              <div className="settings-card__footer">
                {isChange && (
                  <Button
                    label={t("cancel")}
                    className="btn-outline"
                    onClick={closeForm}
                    disabled={isSaving}
                  />
                )}
                <Button
                  label={isChange ? t("saveChange") : t("save")}
                  className="btn-primary"
                  onClick={handleSave}
                  disabled={!canSave}
                  loading={isSaving}
                  icon={<Icon name="bx-check" />}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

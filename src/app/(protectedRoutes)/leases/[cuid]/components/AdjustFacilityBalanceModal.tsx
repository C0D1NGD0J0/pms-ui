"use client";

import { useForm } from "@mantine/form";
import { useTranslations } from "next-intl";
import React, { ChangeEvent, useEffect } from "react";
import { dollarsToCents } from "@utils/currencyMapper";
import { useAdjustFacilityBalance } from "@hooks/useFacility";
import type { FacilityWalletTarget } from "@interfaces/facility.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Button,
  Select,
  Modal,
} from "@components/FormElements";
import {
  FACILITY_ADJUSTMENT_REASON_LENGTH,
  FACILITY_MAX_ADJUSTMENT_IN_CENTS,
} from "@validations/facility.validations";

interface AdjustFacilityBalanceModalProps {
  // A lease wallet ({ luid }) or an outside owner's wallet ({ puid })
  wallet: FacilityWalletTarget;
  onClose: () => void;
  isOpen: boolean;
  cuid: string;
}

interface AdjustFormValues {
  direction: "credit" | "debit";
  amount: string;
  reason: string;
}

const initialValues: AdjustFormValues = {
  direction: "credit",
  amount: "",
  reason: "",
};

export function AdjustFacilityBalanceModal({
  onClose,
  isOpen,
  cuid,
  wallet,
}: AdjustFacilityBalanceModalProps) {
  const t = useTranslations("facility");
  const form = useForm<AdjustFormValues>({
    initialValues,
    validate: {
      amount: (value) => {
        const cents = dollarsToCents(value);
        if (!(cents > 0)) return t("lease.adjust.amountInvalid");
        return cents > FACILITY_MAX_ADJUSTMENT_IN_CENTS
          ? t("lease.adjust.amountTooLarge")
          : null;
      },
      reason: (value) => {
        const length = value.trim().length;
        if (!length) return t("lease.adjust.reasonRequired");
        return length < FACILITY_ADJUSTMENT_REASON_LENGTH.min ||
          length > FACILITY_ADJUSTMENT_REASON_LENGTH.max
          ? t("lease.adjust.reasonLength", FACILITY_ADJUSTMENT_REASON_LENGTH)
          : null;
      },
    },
  });
  const { mutate: adjustBalance, isPending } = useAdjustFacilityBalance(
    cuid,
    wallet,
    onClose
  );

  useEffect(() => {
    if (isOpen) {
      form.setValues(initialValues);
      form.clearErrors();
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.validate().hasErrors) return;
    const amountInCents = dollarsToCents(form.values.amount);
    adjustBalance({
      amountInCents:
        form.values.direction === "credit" ? amountInCents : -amountInCents,
      reason: form.values.reason.trim(),
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title={t("lease.adjust.title")} onClose={onClose} />
      <Modal.Content>
        <form
          id="facility-adjust-form"
          className="resource-form"
          onSubmit={handleSubmit}
        >
          <div className="form-row-2">
            <FormField error={{ msg: "", touched: false }}>
              <FormLabel htmlFor="direction" label={t("lease.adjust.type")} />
              <Select
                id="direction"
                name="direction"
                value={form.values.direction}
                options={[
                  { label: t("lease.adjust.credit"), value: "credit" },
                  { label: t("lease.adjust.debit"), value: "debit" },
                ]}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  form.setFieldValue(
                    "direction",
                    e.target.value as AdjustFormValues["direction"]
                  )
                }
                disabled={isPending}
              />
            </FormField>
            <FormField
              error={{
                msg: (form.errors.amount as string) ?? "",
                touched: !!form.errors.amount,
              }}
            >
              <FormLabel
                htmlFor="amount"
                label={t("lease.adjust.amount")}
                required
              />
              <FormInput
                type="number"
                id="amount"
                name="amount"
                value={form.values.amount}
                placeholder="0.00"
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue("amount", e.target.value)
                }
                disabled={isPending}
              />
            </FormField>
          </div>
          <FormField
            error={{
              msg: (form.errors.reason as string) ?? "",
              touched: !!form.errors.reason,
            }}
          >
            <FormLabel
              htmlFor="reason"
              label={t("lease.adjust.reason")}
              required
            />
            <TextArea
              id="reason"
              name="reason"
              rows={3}
              value={form.values.reason}
              placeholder={t("lease.adjust.reasonPlaceholder")}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                form.setFieldValue("reason", e.target.value)
              }
              disabled={isPending}
            />
            <span className="field-hint">{t("lease.adjust.help")}</span>
          </FormField>
        </form>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label={t("actions.cancel")}
          className="btn btn-default"
          type="button"
          onClick={onClose}
          disabled={isPending}
        />
        <Button
          label={isPending ? t("actions.saving") : t("lease.adjust.submit")}
          className="btn btn-primary"
          type="submit"
          formId="facility-adjust-form"
          loading={isPending}
          disabled={isPending}
        />
      </Modal.Footer>
    </Modal>
  );
}

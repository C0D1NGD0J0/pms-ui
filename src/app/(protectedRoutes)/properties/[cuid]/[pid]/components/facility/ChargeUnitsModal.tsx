"use client";

import { useForm } from "@mantine/form";
import { useTranslations } from "next-intl";
import { TableColumn, Table } from "@components/Table";
import { useChargeFacilityUnits } from "@hooks/useFacility";
import React, { ChangeEvent, useEffect, useState } from "react";
import { dollarsToCents, formatCurrency } from "@utils/currencyMapper";
import type {
  FacilityUnitBalance,
  FacilityItem,
} from "@interfaces/facility.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
  Select,
  Modal,
} from "@components/FormElements";

interface ChargeUnitsModalProps {
  units: FacilityUnitBalance[];
  items: FacilityItem[];
  onClose: () => void;
  currency: string;
  isOpen: boolean;
  cuid: string;
  pid: string;
}

interface ChargeFormValues {
  // Dollar amounts as typed, keyed by wallet (accountId); an empty box skips the unit
  amounts: Record<string, string>;
  description: string;
  itemKey: string;
}

const initialValues: ChargeFormValues = {
  amounts: {},
  description: "",
  itemKey: "",
};

export function ChargeUnitsModal({
  currency,
  isOpen,
  onClose,
  items,
  units,
  cuid,
  pid,
}: ChargeUnitsModalProps) {
  const t = useTranslations("facility");
  const [helperAmount, setHelperAmount] = useState("");
  const form = useForm<ChargeFormValues>({
    initialValues,
    validate: {
      itemKey: (value) => (value ? null : t("charge.errors.itemRequired")),
      description: (value) =>
        value.trim() ? null : t("charge.errors.descriptionRequired"),
      amounts: (amounts) =>
        Object.values(amounts).some((amount) => dollarsToCents(amount) > 0)
          ? null
          : t("charge.errors.noAmounts"),
    },
  });

  const { mutate: saveCharges, isPending } = useChargeFacilityUnits(
    cuid,
    pid,
    onClose
  );

  useEffect(() => {
    if (isOpen) {
      form.setValues(initialValues);
      form.clearErrors();
      setHelperAmount("");
    }
  }, [isOpen]);

  // Metered items are charged from meter readings, not typed amounts
  const itemOptions = items
    .filter((item) => item.kind !== "metered")
    .map((item) => ({ label: item.name, value: item.key }));

  const charges = units
    .map((unit) => ({
      accountId: unit.accountId,
      amountInCents: dollarsToCents(form.values.amounts[unit.accountId] ?? ""),
    }))
    .filter((charge) => charge.amountInCents > 0);
  const totalInCents = charges.reduce(
    (sum, charge) => sum + charge.amountInCents,
    0
  );

  const setAllAmounts = (dollarsPerUnit: string) => {
    form.setFieldValue(
      "amounts",
      Object.fromEntries(units.map((unit) => [unit.accountId, dollarsPerUnit]))
    );
  };

  const splitEqually = () => {
    const totalCents = dollarsToCents(helperAmount);
    if (totalCents <= 0 || units.length === 0) return;
    // Whole cents per unit; the first units absorb the leftover cents
    const base = Math.floor(totalCents / units.length);
    const remainder = totalCents - base * units.length;
    form.setFieldValue(
      "amounts",
      Object.fromEntries(
        units.map((unit, index) => [
          unit.accountId,
          ((base + (index < remainder ? 1 : 0)) / 100).toFixed(2),
        ])
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.validate().hasErrors) return;
    saveCharges({
      itemKey: form.values.itemKey,
      description: form.values.description.trim(),
      charges,
    });
  };

  const columns: TableColumn<FacilityUnitBalance>[] = [
    {
      title: t("property.unit"),
      dataIndex: "unitNumber",
      key: "unitNumber",
      render: (unitNumber: string | null, unit) => (
        <div>
          <div>{unitNumber ?? "—"}</div>
          <div className="table-secondary-text">{unit.billedName ?? ""}</div>
        </div>
      ),
    },
    {
      title: t("property.balance"),
      dataIndex: "balanceInCents",
      key: "balanceInCents",
      render: (balance: number) => formatCurrency(balance, currency),
    },
    {
      title: t("charge.amount"),
      dataIndex: "accountId",
      key: "amount",
      render: (accountId: string) => (
        <FormInput
          type="number"
          id={`charge-${accountId}`}
          name={`charge-${accountId}`}
          value={form.values.amounts[accountId] ?? ""}
          placeholder="0.00"
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            form.setFieldValue(`amounts.${accountId}`, e.target.value)
          }
          disabled={isPending}
        />
      ),
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="large" destroyOnHidden>
      <Modal.Header title={t("charge.title")} onClose={onClose} />
      <Modal.Content>
        <form
          id="facility-charge-form"
          className="resource-form"
          onSubmit={handleSubmit}
        >
          <div className="form-row-2">
            <FormField
              error={{
                msg: (form.errors.itemKey as string) ?? "",
                touched: !!form.errors.itemKey,
              }}
            >
              <FormLabel htmlFor="itemKey" label={t("charge.item")} required />
              <Select
                id="itemKey"
                name="itemKey"
                value={form.values.itemKey}
                placeholder={t("charge.itemPlaceholder")}
                options={itemOptions}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  form.setFieldValue("itemKey", e.target.value)
                }
                disabled={isPending}
              />
            </FormField>
            <FormField
              error={{
                msg: (form.errors.description as string) ?? "",
                touched: !!form.errors.description,
              }}
            >
              <FormLabel
                htmlFor="description"
                label={t("charge.description")}
                required
              />
              <FormInput
                type="text"
                id="description"
                name="description"
                value={form.values.description}
                placeholder={t("charge.descriptionPlaceholder")}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue("description", e.target.value)
                }
                disabled={isPending}
              />
            </FormField>
          </div>

          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="helperAmount" label={t("charge.total")} />
            <div className="flex-row gap-sm align-center">
              <FormInput
                type="number"
                id="helperAmount"
                name="helperAmount"
                value={helperAmount}
                placeholder="0.00"
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setHelperAmount(e.target.value)
                }
                disabled={isPending}
              />
              <Button
                label={t("charge.splitTotal")}
                className="btn btn-outline btn-sm"
                type="button"
                onClick={splitEqually}
                disabled={isPending || !helperAmount}
              />
              <Button
                label={t("charge.applyToAll")}
                className="btn btn-outline btn-sm"
                type="button"
                onClick={() => setAllAmounts(helperAmount)}
                disabled={isPending || !helperAmount}
              />
            </div>
            <span className="field-hint">{t("charge.help")}</span>
          </FormField>

          <Table
            columns={columns}
            dataSource={units}
            rowKey="accountId"
            pagination={false}
            emptyText={t("charge.noUnits")}
          />
          {form.errors.amounts && (
            <span className="field-hint">{form.errors.amounts as string}</span>
          )}
        </form>
      </Modal.Content>
      <Modal.Footer>
        <span className="text-muted">
          {t("charge.summary", {
            count: charges.length,
            total: formatCurrency(totalInCents, currency),
          })}
        </span>
        <Button
          label={t("actions.cancel")}
          className="btn btn-default"
          type="button"
          onClick={onClose}
          disabled={isPending}
        />
        <Button
          label={isPending ? t("actions.saving") : t("charge.submit")}
          className="btn btn-primary"
          type="submit"
          formId="facility-charge-form"
          loading={isPending}
          disabled={isPending || units.length === 0}
        />
      </Modal.Footer>
    </Modal>
  );
}

"use client";

import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import React, { ChangeEvent, useEffect } from "react";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useUpdateFacilitySettings } from "@hooks/useFacility";
import { centsToDollarAmount, dollarsToCents } from "@utils/currencyMapper";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
  Select,
  Modal,
} from "@components/FormElements";
import {
  FacilitySettingsFormValues,
  facilitySettingsSchema,
  emptyFacilityItem,
} from "@validations/facility.validations";
import {
  type PropertyFacilitySettings,
  FACILITY_CATEGORY_KINDS,
  type FacilityCategory,
} from "@interfaces/facility.interface";

const CATEGORIES = [
  "cleaning",
  "security",
  "waste",
  "maintenance",
  "diesel",
  "water",
  "power",
  "gas",
  "other",
] as const;

interface FacilitySettingsModalProps {
  settings: PropertyFacilitySettings | null;
  onClose: () => void;
  isOpen: boolean;
  cuid: string;
  pid: string;
}

const toFormValues = (
  settings: PropertyFacilitySettings | null
): FacilitySettingsFormValues => ({
  billingFrequency: settings?.billingFrequency ?? "quarterly",
  lowBalanceThreshold: centsToDollarAmount(
    settings?.lowBalanceThresholdInCents ?? 0
  ),
  items: (settings?.items ?? []).map((item) => ({
    key: item.key,
    name: item.name,
    category: item.category,
    kind: item.kind,
    amount: centsToDollarAmount(item.amountInCents),
    unitLabel: item.meter?.unitLabel ?? "",
    rate: centsToDollarAmount(item.meter?.ratePerUnitInCents ?? 0),
  })),
});

// Number inputs: an empty box stays empty instead of showing 0 or NaN
const toNumber = (value: string) => (value === "" ? NaN : Number(value));
const toInputValue = (value: number) => (Number.isNaN(value) ? "" : value);

export function FacilitySettingsModal({
  settings,
  onClose,
  isOpen,
  cuid,
  pid,
}: FacilitySettingsModalProps) {
  const t = useTranslations("facility");
  const form = useForm<FacilitySettingsFormValues>({
    validate: zod4Resolver(facilitySettingsSchema),
    initialValues: toFormValues(settings),
  });

  const { mutate: saveSettings, isPending } = useUpdateFacilitySettings(
    cuid,
    pid,
    onClose
  );

  useEffect(() => {
    if (isOpen) {
      const values = toFormValues(settings);
      if (values.items.length === 0) values.items = [{ ...emptyFacilityItem }];
      form.setValues(values);
      form.resetDirty(values);
      form.clearErrors();
      // Saved items that predate the category rule show their error straight away,
      // not only after Save
      if (settings?.items?.length) form.validate();
    }
    // Reload only when the modal opens, so typing isn't overwritten by a refetch
  }, [isOpen]);

  const errorFor = (path: string) => {
    const message = form.errors[path];
    return { msg: message ? t(message as string) : "", touched: !!message };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.validate().hasErrors) return;
    const values = form.values;
    saveSettings({
      billingFrequency: values.billingFrequency,
      lowBalanceThresholdInCents: dollarsToCents(values.lowBalanceThreshold),
      items: values.items.map((item) => ({
        ...(item.key ? { key: item.key } : {}),
        name: item.name.trim(),
        category: item.category,
        kind: item.kind,
        amountInCents: dollarsToCents(item.amount),
        ...(item.kind === "metered"
          ? {
              meter: {
                unitLabel: item.unitLabel.trim(),
                ratePerUnitInCents: dollarsToCents(item.rate),
              },
            }
          : {}),
      })),
    });
  };

  const categoryOptions = CATEGORIES.map((value) => ({
    label: t(`categories.${value}`),
    value,
  }));

  // The category decides which billing kinds make sense; a kind it no longer allows
  // switches to the category's default, and meter details go once it isn't metered
  const handleCategoryChange = (index: number, category: FacilityCategory) => {
    const allowedKinds = FACILITY_CATEGORY_KINDS[category];
    const currentKind = form.values.items[index].kind;
    const kind = allowedKinds.includes(currentKind)
      ? currentKind
      : allowedKinds[0];
    form.setFieldValue(`items.${index}.category`, category);
    form.setFieldValue(`items.${index}.kind`, kind);
    if (kind !== "metered") {
      form.setFieldValue(`items.${index}.unitLabel`, "");
      form.setFieldValue(`items.${index}.rate`, 0);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="large" destroyOnHidden>
      <Modal.Header title={t("settings.title")} onClose={onClose} />
      <Modal.Content>
        <form
          id="facility-settings-form"
          className="resource-form"
          onSubmit={handleSubmit}
        >
          <div className="form-row-2">
            <FormField error={errorFor("billingFrequency")}>
              <FormLabel
                htmlFor="billingFrequency"
                label={t("settings.billingFrequency")}
                required
              />
              <Select
                id="billingFrequency"
                name="billingFrequency"
                value={form.values.billingFrequency}
                options={[
                  { label: t("frequency.quarterly"), value: "quarterly" },
                  { label: t("frequency.annual"), value: "annual" },
                ]}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  form.setFieldValue(
                    "billingFrequency",
                    e.target
                      .value as FacilitySettingsFormValues["billingFrequency"]
                  )
                }
                disabled={isPending}
              />
            </FormField>

            <FormField error={errorFor("lowBalanceThreshold")}>
              <FormLabel
                htmlFor="lowBalanceThreshold"
                label={t("settings.lowBalance")}
              />
              <FormInput
                type="number"
                id="lowBalanceThreshold"
                name="lowBalanceThreshold"
                value={toInputValue(form.values.lowBalanceThreshold)}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue(
                    "lowBalanceThreshold",
                    toNumber(e.target.value)
                  )
                }
                disabled={isPending}
              />
              <span className="field-hint">{t("settings.lowBalanceHelp")}</span>
            </FormField>
          </div>

          <div className="flex-row flex-between">
            <FormLabel htmlFor="facility-items" label={t("settings.items")} />
            <Button
              label={t("settings.addItem")}
              className="btn btn-outline btn-sm"
              type="button"
              onClick={() =>
                form.insertListItem("items", { ...emptyFacilityItem })
              }
              icon={<Icon name="bx-plus" />}
              disabled={isPending}
            />
          </div>
          <span className="field-hint field-hint--visible">
            {t("settings.kindHelp")}
          </span>
          {form.errors.items && (
            <span className="field-hint field-hint--visible">
              {t(form.errors.items as string)}
            </span>
          )}

          {form.values.items.map((item, index) => (
            <div key={item.key ?? `new-${index}`} className="form-section">
              <div className="form-section_header flex-row flex-between align-center">
                <h4 className="form-section_header-title">
                  {item.name || `${t("settings.items")} ${index + 1}`}
                </h4>
                {form.values.items.length > 1 && (
                  <Button
                    label={t("settings.remove")}
                    className="btn btn-danger btn-sm"
                    type="button"
                    onClick={() => form.removeListItem("items", index)}
                    icon={<Icon name="bx-trash" />}
                    disabled={isPending}
                  />
                )}
              </div>

              <div className="form-section_content">
                <div className="form-row-2">
                  <FormField error={errorFor(`items.${index}.name`)}>
                    <FormLabel
                      htmlFor={`item-name-${index}`}
                      label={t("settings.name")}
                      required
                    />
                    <FormInput
                      type="text"
                      id={`item-name-${index}`}
                      name={`item-name-${index}`}
                      value={item.name}
                      placeholder={t("settings.namePlaceholder")}
                      onChange={(e: ChangeEvent<HTMLInputElement>) =>
                        form.setFieldValue(
                          `items.${index}.name`,
                          e.target.value
                        )
                      }
                      disabled={isPending}
                    />
                  </FormField>
                  <FormField error={errorFor(`items.${index}.category`)}>
                    <FormLabel
                      htmlFor={`item-category-${index}`}
                      label={t("settings.category")}
                      required
                    />
                    <Select
                      id={`item-category-${index}`}
                      name={`item-category-${index}`}
                      value={item.category}
                      options={categoryOptions}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                        handleCategoryChange(
                          index,
                          e.target.value as FacilityCategory
                        )
                      }
                      disabled={isPending}
                    />
                    <span className="field-hint">
                      {t(`categoryHints.${item.category}`)}
                    </span>
                  </FormField>
                </div>

                <div className="form-row-2">
                  <FormField error={errorFor(`items.${index}.kind`)}>
                    <FormLabel
                      htmlFor={`item-kind-${index}`}
                      label={t("settings.kind")}
                      required
                    />
                    {FACILITY_CATEGORY_KINDS[item.category].length > 1 ? (
                      <Select
                        id={`item-kind-${index}`}
                        name={`item-kind-${index}`}
                        value={item.kind}
                        options={FACILITY_CATEGORY_KINDS[item.category].map(
                          (value) => ({ label: t(`kinds.${value}`), value })
                        )}
                        onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                          form.setFieldValue(
                            `items.${index}.kind`,
                            e.target.value
                          )
                        }
                        disabled={isPending}
                      />
                    ) : (
                      // Only one kind fits this category, so it isn't a choice
                      <FormInput
                        type="text"
                        id={`item-kind-${index}`}
                        name={`item-kind-${index}`}
                        value={t(`settings.kindFixedFor.${item.kind}`)}
                        readOnly
                        disabled
                      />
                    )}
                  </FormField>
                  <FormField error={errorFor(`items.${index}.amount`)}>
                    <FormLabel
                      htmlFor={`item-amount-${index}`}
                      label={
                        item.kind === "fixed"
                          ? t("settings.amount")
                          : t("settings.expectedAmount")
                      }
                      required
                    />
                    <FormInput
                      type="number"
                      id={`item-amount-${index}`}
                      name={`item-amount-${index}`}
                      value={toInputValue(item.amount)}
                      onChange={(e: ChangeEvent<HTMLInputElement>) =>
                        form.setFieldValue(
                          `items.${index}.amount`,
                          toNumber(e.target.value)
                        )
                      }
                      disabled={isPending}
                    />
                  </FormField>
                </div>

                {item.kind === "metered" && (
                  <div className="form-row-2">
                    <FormField error={errorFor(`items.${index}.unitLabel`)}>
                      <FormLabel
                        htmlFor={`item-unit-${index}`}
                        label={t("settings.unitLabel")}
                        required
                      />
                      <FormInput
                        type="text"
                        id={`item-unit-${index}`}
                        name={`item-unit-${index}`}
                        value={item.unitLabel}
                        placeholder={t("settings.unitLabelPlaceholder")}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          form.setFieldValue(
                            `items.${index}.unitLabel`,
                            e.target.value
                          )
                        }
                        disabled={isPending}
                      />
                    </FormField>
                    <FormField error={errorFor(`items.${index}.rate`)}>
                      <FormLabel
                        htmlFor={`item-rate-${index}`}
                        label={t("settings.rate")}
                        required
                      />
                      <FormInput
                        type="number"
                        id={`item-rate-${index}`}
                        name={`item-rate-${index}`}
                        value={toInputValue(item.rate)}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          form.setFieldValue(
                            `items.${index}.rate`,
                            toNumber(e.target.value)
                          )
                        }
                        disabled={isPending}
                      />
                    </FormField>
                  </div>
                )}
              </div>
            </div>
          ))}

          <span className="field-hint field-hint--visible">
            {t("settings.appliesNextPeriod")}
          </span>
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
          label={isPending ? t("actions.saving") : t("actions.save")}
          className="btn btn-primary"
          type="submit"
          formId="facility-settings-form"
          loading={isPending}
          disabled={isPending}
        />
      </Modal.Footer>
    </Modal>
  );
}

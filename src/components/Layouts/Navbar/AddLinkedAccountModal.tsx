"use client";

import { useForm } from "@mantine/form";
import React, { useEffect } from "react";
import { useTranslations } from "next-intl";
import { getStatedCountry } from "@utils/helpers";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { getCurrencyForCountry } from "@utils/currencyMapper";
import {
  LinkedAccountFormValues,
  linkedAccountSchema,
} from "@validations/auth.validations";
import {
  LocationAutocomplete,
  FormField,
  FormInput,
  FormLabel,
  Button,
  Modal,
} from "@components/FormElements";

interface AddLinkedAccountModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: LinkedAccountFormValues) => void;
}

const emptyValues: LinkedAccountFormValues = { displayName: "", location: "" };

/** Owner's second account for properties in the other region; it shares the current plan. */
export const AddLinkedAccountModal: React.FC<AddLinkedAccountModalProps> = ({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const t = useTranslations("nav.linkedAccount");
  const form = useForm<LinkedAccountFormValues>({
    initialValues: emptyValues,
    validate: zod4Resolver(linkedAccountSchema),
  });

  useEffect(() => {
    if (!isOpen) {
      form.setValues(emptyValues);
      form.resetTouched();
      form.clearErrors();
    }
    // Reset only when the modal closes
  }, [isOpen]);

  const statedCountry = getStatedCountry(form.values.location);
  const locationHint = statedCountry
    ? t("accountCountry", {
        country: statedCountry.name,
        currency: getCurrencyForCountry(statedCountry.code),
      })
    : t("locationHint");

  const handleSubmit = () => {
    const { hasErrors } = form.validate();
    if (hasErrors) return;
    onSubmit(form.values);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium">
      <Modal.Header title={t("title")} onClose={onClose} />
      <Modal.Content>
        <div className="modal-body resource-form">
          <p className="text-muted">{t("description")}</p>

          <FormField
            error={{
              msg: (form.errors.displayName as string) ?? "",
              touched: !!form.errors.displayName,
            }}
          >
            <FormLabel
              htmlFor="linkedAccountName"
              label={t("displayName")}
              required
            />
            <FormInput
              id="linkedAccountName"
              name="displayName"
              value={form.values.displayName}
              onChange={(e) =>
                form.setFieldValue("displayName", e.target.value)
              }
              maxLength={100}
              disabled={isSubmitting}
              hasError={!!form.errors.displayName}
            />
          </FormField>

          <LocationAutocomplete
            label={t("location")}
            icon="bx-map"
            placeholder={t("locationPlaceholder")}
            name="location"
            value={form.values.location}
            onChange={(picked) =>
              form.setFieldValue(
                "location",
                typeof picked === "string" ? picked : picked.target.value
              )
            }
            error={form.errors.location as string}
            hint={locationHint}
          />
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label={t("cancel")}
          className="btn-outline"
          onClick={onClose}
          disabled={isSubmitting}
        />
        <Button
          label={t("submit")}
          className="btn-primary"
          onClick={handleSubmit}
          disabled={isSubmitting}
          loading={isSubmitting}
        />
      </Modal.Footer>
    </Modal>
  );
};

"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useForm } from "@mantine/form";
import { useAuth } from "@store/auth.store";
import { useTranslations } from "next-intl";
import { authService } from "@services/auth";
import { useErrorHandler } from "@hooks/index";
import { useMutation } from "@tanstack/react-query";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { FormSection } from "@components/FormLayout/formSection";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
} from "@components/FormElements";
import {
  type ChangePasswordFormValues,
  ChangePasswordSchema,
} from "@validations/auth.validations";

import { PasskeyManager } from "./PasskeyManager";
import { AccountDeletionModal } from "./AccountDeletionModal";

export const SecurityTab: React.FC = () => {
  const t = useTranslations("profile");
  const { user } = useAuth();
  const cuid = user?.client?.cuid || "";
  const uid = user?.uid || "";
  const { openNotification } = useNotification();
  const { handleMutationError } = useErrorHandler();
  const [isDeletionModalOpen, setIsDeletionModalOpen] = useState(false);

  const form = useForm<ChangePasswordFormValues>({
    initialValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    validate: zod4Resolver(ChangePasswordSchema),
    validateInputOnBlur: true,
  });

  const { mutate: changePassword, isPending } = useMutation({
    mutationFn: (values: ChangePasswordFormValues) =>
      authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => {
      openNotification(
        "success",
        t("security.passwordUpdated"),
        t("security.passwordUpdatedMessage")
      );
      form.reset();
    },
    onError: (error) => {
      handleMutationError(error, t("security.passwordUpdateFailed"));
    },
  });

  const handleSubmit = () => {
    const validation = form.validate();
    if (validation.hasErrors) return;
    changePassword(form.values);
  };

  return (
    <div className="resource-form">
      <FormSection
        title={t("security.changePassword")}
        description={t("security.changePasswordDescription")}
      >
        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors.currentPassword as string) ?? "",
              touched: form.isTouched("currentPassword"),
            }}
          >
            <FormLabel
              htmlFor="currentPassword"
              label={t("security.currentPassword")}
              required
            />
            <FormInput
              id="currentPassword"
              name="currentPassword"
              type="password"
              value={form.values.currentPassword}
              onChange={(e) =>
                form.setFieldValue("currentPassword", e.target.value)
              }
              placeholder={t("security.currentPasswordPlaceholder")}
            />
          </FormField>
        </div>

        <div className="form-row-2">
          <FormField
            error={{
              msg: (form.errors.newPassword as string) ?? "",
              touched: form.isTouched("newPassword"),
            }}
          >
            <FormLabel
              htmlFor="newPassword"
              label={t("security.newPassword")}
              required
            />
            <FormInput
              id="newPassword"
              name="newPassword"
              type="password"
              value={form.values.newPassword}
              onChange={(e) =>
                form.setFieldValue("newPassword", e.target.value)
              }
              placeholder={t("security.newPasswordPlaceholder")}
            />
          </FormField>

          <FormField
            error={{
              msg: (form.errors.confirmPassword as string) ?? "",
              touched: form.isTouched("confirmPassword"),
            }}
          >
            <FormLabel
              htmlFor="confirmPassword"
              label={t("security.confirmPassword")}
              required
            />
            <FormInput
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={form.values.confirmPassword}
              onChange={(e) =>
                form.setFieldValue("confirmPassword", e.target.value)
              }
              placeholder={t("security.confirmPasswordPlaceholder")}
              disabled={!form.values.newPassword}
            />
          </FormField>
        </div>

        <div className="form-actions">
          <Button
            type="button"
            label={t("security.updatePassword")}
            className="btn btn-primary"
            icon={<Icon name="bx-shield-check" />}
            onClick={handleSubmit}
            disabled={!form.isValid() || isPending}
            loading={isPending}
          />
        </div>
      </FormSection>

      <FormSection
        title={t("security.passkeys")}
        description={t("security.passkeysDescription")}
      >
        <PasskeyManager cuid={cuid} />
      </FormSection>

      <FormSection
        title={t("security.dangerZone")}
        description={t("security.dangerZoneDescription")}
      >
        <div className="form-actions">
          <Button
            type="button"
            label={t("security.requestAccountDeletion")}
            className="btn btn-danger"
            icon={<Icon name="bx-trash" />}
            onClick={() => setIsDeletionModalOpen(true)}
          />
        </div>
      </FormSection>

      <AccountDeletionModal
        isOpen={isDeletionModalOpen}
        onClose={() => setIsDeletionModalOpen(false)}
        cuid={cuid}
        uid={uid}
      />
    </div>
  );
};

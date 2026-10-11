"use client";

import { useForm } from "@mantine/form";
import { CLIENT_QUERY_KEYS } from "@src/utils";
import { clientService } from "@services/client";
import { IClient } from "@interfaces/client.interface";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { zodResolver } from "mantine-form-zod-resolver";
import { useNotification } from "@hooks/useNotification";
import { validateForm, parseError } from "@utils/helpers";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useCallback, useEffect, useState, useMemo, useRef } from "react";
import {
  UpdateClientDetailsFormData,
  updateClientDetailsSchema,
} from "@validations/client.validations";

interface UseClientFormProps {
  clientData: IClient;
  cuid: string;
}

// Locked by the API once a payment processor exists; sending them at all is rejected.
export const PROCESSOR_LOCKED_COMPANY_FIELDS = [
  "companyAddress",
  "legalEntityName",
  "registrationNumber",
] as const;

// Mirrors the API's SUPER_ADMIN_ONLY_CLIENT_FIELDS: only client:update holders may send these.
export const SUPER_ADMIN_ONLY_CLIENT_FIELDS = {
  companyProfile: ["legalEntityName", "registrationNumber", "companyAddress"],
  settings: [
    "defaultCurrency",
    "vendorPayoutMode",
    "requireDepositRefundApproval",
  ],
  topLevel: ["dataProcessingConsent"],
} as const;

const omitKeys = <T extends object>(source: T, keys: readonly string[]): T =>
  Object.fromEntries(
    Object.entries(source).filter(([key]) => !keys.includes(key))
  ) as T;

// The API returns more fields than the form types declare (e.g. companyAddress, defaultCurrency)
const readField = (source: object | undefined, key: string): unknown =>
  (source as Record<string, unknown> | undefined)?.[key];

/**
 * Strips processor-locked fields from the update payload: always when a payment
 * processor exists, otherwise only when unchanged (sending them back is a no-op
 * and processor status isn't exposed to every admin role). Callers without
 * client:update never send super-admin-only fields (the API rejects them).
 */
export const buildClientUpdatePayload = (
  values: UpdateClientDetailsFormData,
  clientData: IClient,
  hasPaymentProcessor: boolean,
  canEditSuperAdminFields: boolean
): UpdateClientDetailsFormData => {
  const payload = { ...values };

  if (values.companyProfile) {
    const lockedCompanyFields = PROCESSOR_LOCKED_COMPANY_FIELDS.filter(
      (field) =>
        hasPaymentProcessor ||
        readField(values.companyProfile, field) ===
          readField(clientData.companyProfile, field)
    );
    payload.companyProfile = omitKeys(
      values.companyProfile,
      lockedCompanyFields
    );
  }

  if (values.settings) {
    const isCurrencyUnchanged =
      readField(values.settings, "defaultCurrency") ===
      readField(clientData.settings, "defaultCurrency");
    if (hasPaymentProcessor || isCurrencyUnchanged) {
      payload.settings = omitKeys(values.settings, ["defaultCurrency"]);
    }
  }

  if (canEditSuperAdminFields) return payload;

  const adminPayload = omitKeys(
    payload,
    SUPER_ADMIN_ONLY_CLIENT_FIELDS.topLevel
  );
  if (adminPayload.companyProfile) {
    adminPayload.companyProfile = omitKeys(
      adminPayload.companyProfile,
      SUPER_ADMIN_ONLY_CLIENT_FIELDS.companyProfile
    );
  }
  if (adminPayload.settings) {
    adminPayload.settings = omitKeys(
      adminPayload.settings,
      SUPER_ADMIN_ONLY_CLIENT_FIELDS.settings
    );
  }
  return adminPayload;
};

export const useClientForm = ({ clientData, cuid }: UseClientFormProps) => {
  const { openNotification } = useNotification();
  const { user } = useCurrentUser();
  const hasPaymentProcessor = !!user?.paymentProcessor?.isSetup;
  const { canEditClient } = useUnifiedPermissions();
  const canEditSuperAdminFields = canEditClient();
  const queryClient = useQueryClient();
  const [lastManualSave, setLastManualSave] = useState<Date | null>(null);
  const [lastAutoSave, setLastAutoSave] = useState<Date | null>(null);
  const lastSavedValues = useRef<UpdateClientDetailsFormData | null>(null);

  const form = useForm<UpdateClientDetailsFormData>({
    validate: zodResolver(updateClientDetailsSchema),
    initialValues: {
      displayName: clientData.displayName || "",
      dataProcessingConsent: clientData.dataProcessingConsent,
      companyProfile: clientData.companyProfile,
      settings: clientData.settings,
    },
    validateInputOnBlur: true,
    validateInputOnChange: true,
  });

  useEffect(() => {
    if (clientData.displayName) {
      form.setValues({
        displayName: clientData.displayName || "",
        dataProcessingConsent: clientData.dataProcessingConsent,
        companyProfile: clientData.companyProfile,
        settings: clientData.settings,
      });
      form.resetDirty();
    }
  }, [clientData.displayName]);
  const hasUnsavedChanges = form.isDirty();

  const autoSaveMutation = useMutation({
    mutationFn: (data: UpdateClientDetailsFormData) =>
      clientService.updateClient(cuid, data),
    onSuccess: (data, variables) => {
      setLastAutoSave(new Date());
      lastSavedValues.current = variables;
      form.resetDirty();
      openNotification("success", "Auto-saved", "Changes saved automatically");
      queryClient.invalidateQueries({
        queryKey: CLIENT_QUERY_KEYS.getClientBycuid(cuid),
      });
    },
    onError: (error: any) => {
      const { message } = parseError(error);
      console.error("Auto-save failed:", error);
      openNotification("error", "Auto-save failed", message);
    },
  });

  const manualSaveMutation = useMutation({
    mutationFn: (data: UpdateClientDetailsFormData) =>
      clientService.updateClient(cuid, data),
    onSuccess: (data, variables) => {
      setLastManualSave(new Date());
      setLastAutoSave(null);
      lastSavedValues.current = variables;

      form.resetDirty();
      openNotification(
        "success",
        "Saved Successfully",
        "All changes have been saved"
      );

      queryClient.invalidateQueries({
        queryKey: CLIENT_QUERY_KEYS.getClientBycuid(cuid),
      });
    },
    onError: (error: any) => {
      const { message, fieldErrors } = parseError(error);

      if (Object.keys(fieldErrors).length > 0) {
        const formattedErrors: Record<string, string> = {};
        Object.entries(fieldErrors).forEach(([field, errors]) => {
          formattedErrors[field] = (errors as any)[0];
        });
        form.setErrors(formattedErrors);
      }

      openNotification("error", "Save Failed", message);
    },
  });

  const triggerAutoSave = useCallback(async () => {
    if (!hasUnsavedChanges) return Promise.resolve();

    const validationResult = form.validate();
    if (validationResult.hasErrors) {
      throw new Error("Please fix validation errors before switching tabs");
    }

    return autoSaveMutation.mutateAsync(
      buildClientUpdatePayload(
        form.values,
        clientData,
        hasPaymentProcessor,
        canEditSuperAdminFields
      )
    );
  }, [
    hasUnsavedChanges,
    form,
    autoSaveMutation,
    clientData,
    hasPaymentProcessor,
    canEditSuperAdminFields,
  ]);

  const triggerManualSave = useCallback(async () => {
    if (!hasUnsavedChanges) {
      openNotification("info", "No Changes", "No changes to save");
      return;
    }

    if (
      !validateForm(
        form,
        openNotification,
        "Validation Error",
        "Please fix the errors before saving"
      )
    )
      return;

    return manualSaveMutation.mutateAsync(
      buildClientUpdatePayload(
        form.values,
        clientData,
        hasPaymentProcessor,
        canEditSuperAdminFields
      )
    );
  }, [
    hasUnsavedChanges,
    form,
    manualSaveMutation,
    openNotification,
    clientData,
    hasPaymentProcessor,
    canEditSuperAdminFields,
  ]);

  const revertChanges = useCallback(() => {
    form.setValues({
      displayName: clientData.displayName || "",
      dataProcessingConsent: clientData.dataProcessingConsent,
      companyProfile: clientData.companyProfile,
      settings: clientData.settings,
    });
    form.resetDirty();
    form.clearErrors();
    openNotification(
      "info",
      "Changes Reverted",
      "All unsaved changes have been discarded"
    );
  }, [form, clientData, openNotification]);

  const getFieldStatus = useCallback(
    (fieldName: string) => {
      const isDirty = form.isDirty(fieldName);

      if (isDirty) return "pending";
      return "saved";
    },
    [form]
  );

  // Define which fields belong to which tab
  const tabFields = useMemo(
    () => ({
      profile: ["displayName"],
      identification: [
        "identification.taxId",
        "identification.ssn",
        "identification.businessLicenseNumber",
        "identification.vatNumber",
      ],
      company: [
        "companyProfile.name",
        "companyProfile.industry",
        "companyProfile.size",
        "companyProfile.website",
        "companyProfile.registrationNumber",
        "companyProfile.description",
      ],
      preferences: [
        "settings.lang",
        "settings.timeZone",
        "settings.notificationPreferences.email",
        "settings.notificationPreferences.sms",
        "settings.notificationPreferences.inApp",
      ],
    }),
    []
  );

  // Check if a specific tab has validation errors
  const hasTabErrors = useCallback(
    (tabId: string): boolean => {
      const relevantFields = tabFields[tabId as keyof typeof tabFields] || [];

      return relevantFields.some((field) => {
        // Check if field has errors in form.errors
        if (form.errors[field as keyof typeof form.errors]) {
          return true;
        }

        // Handle nested field paths (e.g., "identification.taxId")
        if (field.includes(".")) {
          const parts = field.split(".");
          let errorObj: any = form.errors;

          for (const part of parts) {
            if (!errorObj || typeof errorObj !== "object") return false;
            errorObj = errorObj[part];
            if (errorObj && typeof errorObj === "string") return true;
          }
        }

        return false;
      });
    },
    [form.errors, tabFields]
  );

  const saveStatus = {
    hasUnsavedChanges,
    isAutoSaving: autoSaveMutation.isPending,
    isManuallySaving: manualSaveMutation.isPending,
    lastAutoSave,
    lastManualSave,
  };

  return {
    form,
    saveStatus,
    hasTabErrors,
    revertChanges,
    getFieldStatus,
    triggerAutoSave,
    triggerManualSave,
    hasUnsavedChanges,
    isAutoSaving: autoSaveMutation.isPending,
    isManuallySaving: manualSaveMutation.isPending,
  };
};

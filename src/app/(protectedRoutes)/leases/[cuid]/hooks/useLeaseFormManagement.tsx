"use client";

import React from "react";
import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { userService } from "@services/users";
import { differenceInMonths } from "date-fns";
import { getPersonName } from "@utils/helpers";
import { useQuery } from "@tanstack/react-query";
import { AccordionItem } from "@components/Accordion";
import { useEntitlements } from "@src/hooks/contexts";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { centsToDollarAmount } from "@utils/currencyMapper";
import { TENANT_SELECTION_TYPE, FORM_MODE } from "@utils/constants";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { transformLeaseForEdit, canEditLease } from "@utils/leaseHelpers";
import { useCallback, ChangeEvent, useEffect, useState, useMemo } from "react";
import {
  getLeaseTabForPath,
  leaseTabFields,
  leaseSchema,
  LeaseTabId,
} from "@validations/lease.validations";
import {
  defaultLeaseFormValues,
  LeaseableProperty,
  LeaseDocumentItem,
  SigningMethodEnum,
  LeaseFormValues,
  LeaseTypeEnum,
  UtilityEnum,
} from "@interfaces/lease.interface";

import { getLeaseMediaKey } from "../utils/leaseMedia";
import { useGetLeasePreview } from "./useLeasePreview";
import { useGetLeaseByLuid } from "./useGetLeaseByLuid";
import { useAvailableTenants } from "./useAvailableTenants";
import { useLeaseDuplication } from "./useLeaseDuplication";
import { useLeaseableProperties } from "./useLeaseableProperties";
import {
  PropertySelectionTab,
  FinancialDetailsTab,
  AdditionalTermsTab,
  RenewalOptionsTab,
  LeaseTermsTab,
  TenantInfoTab,
  LeaseNotesTab,
  SignatureTab,
  CoTenantsTab,
  DocumentsTab,
} from "../components";

export type LeaseFormMode = "create" | "edit";

export type LeaseFormManagementProps = {
  cuid: string;
  mode: LeaseFormMode;
  luid?: string;
  initialValues?: LeaseFormValues;
};

// leaseTabFields keys → accordion section ids (only Lease Terms differs)
const LEASE_TAB_SECTION_IDS: Record<LeaseTabId, string> = {
  property: "property",
  tenant: "tenant",
  leaseTerms: "lease-terms",
  financial: "financial",
  signature: "signature",
  renewalOptions: "renewalOptions",
  additional: "additional",
  cotenants: "cotenants",
  documents: "documents",
};

export function useLeaseFormManagement({
  cuid,
  mode,
  luid,
  initialValues = defaultLeaseFormValues,
}: LeaseFormManagementProps) {
  const permissions = useUnifiedPermissions();
  const { currentRole } = permissions;
  const { hasFeature } = useEntitlements();
  const canUseESignature = hasFeature("eSignature");
  const [selectedProperty, setSelectedProperty] =
    useState<LeaseableProperty | null>(null);

  const [tenantSelectionType, setTenantSelectionType] = useState<
    "existing" | "invite"
  >(TENANT_SELECTION_TYPE.EXISTING);

  const [showPreview, setShowPreview] = useState(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(
    mode === FORM_MODE.EDIT
  );
  const [originalValues, setOriginalValues] = useState<LeaseFormValues | null>(
    null
  );

  const leaseForm = useForm<LeaseFormValues>({
    initialValues,
    validateInputOnBlur: true,
    validate: zod4Resolver(leaseSchema),
  });

  // Fields the form changed on its own (e.g. switching rent to yearly), confirmed in a
  // popup on submit before the save goes ahead
  const [autoAdjustments, setAutoAdjustments] = useState<string[]>([]);
  const [pendingSubmit, setPendingSubmit] = useState<(() => void) | null>(null);
  const recordAutoAdjustments = useCallback((changes: string[]) => {
    setAutoAdjustments((previous) => [...new Set([...previous, ...changes])]);
  }, []);
  const confirmAutoAdjustments = useCallback(
    (proceed: () => void) => {
      if (!autoAdjustments.length) {
        proceed();
        return;
      }
      setPendingSubmit(() => proceed);
    },
    [autoAdjustments]
  );
  const autoAdjustmentsConfirm = {
    isOpen: !!pendingSubmit,
    changes: autoAdjustments,
    onConfirm: () => {
      const proceed = pendingSubmit;
      setPendingSubmit(null);
      setAutoAdjustments([]);
      proceed?.();
    },
    onReview: () => setPendingSubmit(null),
  };

  const {
    isDuplicating,
    duplicateSource,
    duplicateData,
    error: duplicateError,
  } = useLeaseDuplication(mode === FORM_MODE.CREATE ? cuid : "");

  const {
    data: leaseDataResponse,
    isLoading: isLoadingEdit,
    isError: isEditError,
  } = useGetLeaseByLuid(
    mode === FORM_MODE.EDIT && luid ? cuid : "",
    mode === FORM_MODE.EDIT && luid ? luid : "",
    false
  );

  const isLimitedEdit = useMemo(() => {
    if (mode !== FORM_MODE.EDIT || !leaseDataResponse?.lease || isLoadingEdit)
      return false;
    return (
      canEditLease(leaseDataResponse.lease, currentRole).limitedEdit ?? false
    );
  }, [mode, leaseDataResponse?.lease, isLoadingEdit, currentRole]);

  const { previewHtml, isLoadingPreview, fetchPreview } = useGetLeasePreview(
    mode === FORM_MODE.EDIT && luid ? cuid : "",
    mode === FORM_MODE.EDIT && luid ? luid : ""
  );

  const { data: propertiesResult, isLoading: isLoadingProperties } =
    useLeaseableProperties(true);

  const { data: availableTenants = [], isLoading: isLoadingTenants } =
    useAvailableTenants({ cuid });

  const { data: managersResult, isLoading: isLoadingManagers } = useQuery({
    queryKey: [`/users/${cuid}/assignable-users`],
    queryFn: () => userService.getClientPropertyManagers(cuid, { limit: 100 }),
    enabled: !!cuid,
  });

  const properties = propertiesResult?.properties || [];
  const propertiesMetadata = propertiesResult?.metadata || null;
  const filteredProperties = propertiesMetadata?.filteredProperties || [];
  const filteredCount = propertiesMetadata?.filteredCount || 0;

  const propertyOptions = useMemo(() => {
    // Listed but not selectable until ownership is resolved (e.g. imported and unverified)
    return properties.map((property) => ({
      value: property.pid,
      label: `${property.name} - ${property.address}`,
      disabled: !!property.leasingBlockedReason,
      property,
    }));
  }, [properties]);

  const unitOptions = useMemo(() => {
    if (!selectedProperty || !selectedProperty.units) return [];

    return selectedProperty.units.map((unit) => ({
      value: unit.puid,
      label: unit.unitNumber,
      unit,
    }));
  }, [selectedProperty]);

  const tenantOptions = useMemo(() => {
    return [
      { value: "", label: "Select a tenant" },
      ...availableTenants.map((tenant) => ({
        value: tenant.uid,
        label: `${tenant.fullName} - ${tenant.email}`,
      })),
    ];
  }, [availableTenants]);

  const managerOptions = useMemo(() => {
    const items: any[] = managersResult?.items || [];
    return [
      { value: "", label: "No specific manager" },
      ...items.map((m) => ({
        value: m.uid,
        label: getPersonName(m),
      })),
    ];
  }, [managersResult]);

  const handleTenantSelectionTypeChange = useCallback(
    (type: "existing" | "invite") => {
      setTenantSelectionType(type);

      if (type === TENANT_SELECTION_TYPE.EXISTING) {
        leaseForm.setFieldValue("tenantInfo", {
          uid: "",
          email: undefined,
          firstName: undefined,
          lastName: undefined,
        });
      } else {
        leaseForm.setFieldValue("tenantInfo", {
          uid: undefined,
          email: "",
          firstName: "",
          lastName: "",
        });
      }
    },
    [leaseForm]
  );

  const handleOnChange = useCallback(
    (
      e:
        | ChangeEvent<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
          >
        | string
        | boolean,
      field?: string
    ) => {
      let actualValue: string | boolean;
      let actualField: string | undefined = field;
      if (typeof e === "string" || typeof e === "boolean") {
        actualValue = e;
      } else {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        actualValue = type === "checkbox" ? checked : value;
        actualField = field || name;
      }

      if (actualField === "property.pid" && typeof actualValue === "string") {
        const property = properties.find((p) => p.pid === actualValue);
        setSelectedProperty(property || null);
        if (property) {
          const hasUnits = property.units && property.units.length > 0;
          leaseForm.setFieldValue("property", {
            ...leaseForm.values.property,
            pid: property.pid,
            address: property.address,
            propertyType: property.propertyType,
            puid: "",
            hasUnits,
          });

          let templateType: string;

          if (!hasFeature("leaseTemplates")) {
            templateType = "generic";
          } else {
            const propertyType = property.propertyType?.toLowerCase();
            const typeMapping: Record<string, string> = {
              house: "residential-single-family",
              townhouse: "residential-single-family",
              apartment: "residential-apartment",
              condominium: "residential-apartment",
              commercial: "commercial-office",
              industrial: "commercial-office",
            };
            templateType =
              typeMapping[propertyType] || "residential-single-family";
          }

          leaseForm.setFieldValue("templateType", templateType);

          // Yearly rent is a market option; a property outside those markets is monthly
          if (
            !property.annualRentAllowed &&
            leaseForm.values.fees.paymentFrequency === "annual"
          ) {
            leaseForm.setFieldValue("fees.paymentFrequency", "monthly");
          }

          if (property.financialInfo) {
            if (property.financialInfo.rentAmount) {
              leaseForm.setFieldValue(
                "fees.rentAmount",
                centsToDollarAmount(property.financialInfo.rentAmount)
              );
            }
            if (property.financialInfo.securityDeposit) {
              leaseForm.setFieldValue(
                "fees.securityDeposit",
                centsToDollarAmount(property.financialInfo.securityDeposit)
              );
            }
          }

          // Currency from property (auto-derived from country on the backend)
          if (property.financialInfo?.currency) {
            leaseForm.setFieldValue(
              "fees.currency",
              property.financialInfo.currency
            );
          }
        }
      } else if (
        actualField &&
        typeof actualField === "string" &&
        actualField.includes(".")
      ) {
        const [parent, child] = actualField.split(".");
        const parentValue = leaseForm.values[parent as keyof LeaseFormValues];
        if (
          parentValue &&
          typeof parentValue === "object" &&
          !Array.isArray(parentValue)
        ) {
          leaseForm.setFieldValue(parent as any, {
            ...parentValue,
            [child]: actualValue,
          });
        }
      } else if (actualField) {
        leaseForm.setFieldValue(actualField as any, actualValue);
      }

      if (actualField === "property.puid" && typeof actualValue === "string") {
        const unit = selectedProperty?.units?.find(
          (u) => u.puid === actualValue
        );
        if (unit?.financialInfo) {
          if (unit.financialInfo.rentAmount) {
            leaseForm.setFieldValue(
              "fees.rentAmount",
              centsToDollarAmount(unit.financialInfo.rentAmount)
            );
          }
          if (unit.financialInfo.securityDeposit) {
            leaseForm.setFieldValue(
              "fees.securityDeposit",
              centsToDollarAmount(unit.financialInfo.securityDeposit)
            );
          }
          if (unit.financialInfo.currency) {
            leaseForm.setFieldValue(
              "fees.currency",
              unit.financialInfo.currency
            );
          }
        }
      }
    },
    [leaseForm, properties, selectedProperty]
  );

  const handleCoTenantChange = useCallback(
    (index: number, field: string, value: string) => {
      const coTenants = [...(leaseForm.values.coTenants || [])];
      if (coTenants[index]) {
        coTenants[index] = {
          ...coTenants[index],
          [field]: value,
        };
        leaseForm.setFieldValue("coTenants", coTenants);
      }
    },
    [leaseForm]
  );

  const addCoTenant = useCallback(() => {
    const coTenants = leaseForm.values.coTenants || [];
    leaseForm.setFieldValue("coTenants", [
      ...coTenants,
      { name: "", email: "", phone: "", occupation: "", relationship: "" },
    ]);
  }, [leaseForm]);

  const removeCoTenant = useCallback(
    (index: number) => {
      const coTenants = leaseForm.values.coTenants || [];
      leaseForm.setFieldValue(
        "coTenants",
        coTenants.filter((_, i) => i !== index)
      );
    },
    [leaseForm]
  );

  const handleUtilityToggle = useCallback(
    (utility: UtilityEnum, checked: boolean) => {
      const utilities = leaseForm.values.utilitiesIncluded || [];
      if (checked) {
        leaseForm.setFieldValue("utilitiesIncluded", [...utilities, utility]);
      } else {
        leaseForm.setFieldValue(
          "utilitiesIncluded",
          utilities.filter((u) => u !== utility)
        );
      }
    },
    [leaseForm]
  );

  const handlePreviewClick = useCallback(() => {
    if (mode === FORM_MODE.EDIT) {
      fetchPreview();
      setShowPreview(true);
    }
  }, [mode, fetchPreview]);

  const clearPreview = useCallback(() => {
    setShowPreview(false);
  }, []);

  const hasTabErrors = useCallback(
    (tabId: string): boolean => {
      const relevantFields =
        leaseTabFields[tabId as keyof typeof leaseTabFields] || [];

      return relevantFields.some((field) => {
        if (leaseForm.errors[field as keyof typeof leaseForm.errors]) {
          return true;
        }

        if (field.includes(".")) {
          const parent = field.split(".")[0];
          if (leaseForm.errors[parent as keyof typeof leaseForm.errors]) {
            return true;
          }
        }

        return false;
      });
    },
    [leaseForm.errors]
  );

  // Same rules the Create button checks (leaseForm.isValid), run quietly so they
  // can drive the checkmarks and the "still needed" hint without showing errors early
  const validationIssues = useMemo(() => {
    const result = leaseSchema.safeParse(leaseForm.values);
    if (result.success) return [];
    return result.error.issues.map((issue) => {
      const path = issue.path.join(".");
      return { path, message: issue.message, tabId: getLeaseTabForPath(path) };
    });
  }, [leaseForm.values]);

  const tabsWithIssues = useMemo(
    () => new Set(validationIssues.map((issue) => issue.tabId)),
    [validationIssues]
  );

  // A tab's required fields are filled in (rules are checked separately above)
  const areTabFieldsFilled = useCallback(
    (tabId: string): boolean => {
      const values = leaseForm.values;

      switch (tabId) {
        case "property":
          if (!values.property.pid) return false;
          if (values.property.propertyType) {
            const requiresUnit =
              selectedProperty?.units && selectedProperty.units.length > 0;
            if (requiresUnit && !values.property.puid) return false;
          }
          return true;

        case "tenant":
          const hasId =
            values.tenantInfo.uid && values.tenantInfo.uid.trim() !== "";
          const hasEmail =
            values.tenantInfo.email && values.tenantInfo.email.trim() !== "";
          const hasFirstName =
            values.tenantInfo.firstName &&
            values.tenantInfo.firstName.trim() !== "";
          const hasLastName =
            values.tenantInfo.lastName &&
            values.tenantInfo.lastName.trim() !== "";
          return !!hasId || !!(hasEmail && hasFirstName && hasLastName);

        case "leaseTerms":
          return !!(
            values.type &&
            values.templateType &&
            values.duration.startDate &&
            values.duration.endDate
          );

        case "financial":
          return !!(
            values.fees.rentAmount > 0 &&
            values.fees.securityDeposit >= 0 &&
            values.fees.rentDueDay >= 1 &&
            values.fees.rentDueDay <= 31 &&
            values.fees.acceptedPaymentMethod
          );

        case "signature":
          return !!values.signingMethod;

        case "renewalOptions":
          if (!values.renewalOptions?.autoRenew) return true;
          return !!(
            values.renewalOptions.noticePeriodDays &&
            values.renewalOptions.renewalTermMonths
          );

        case "additional":
        case "cotenants":
        case "documents":
          return true;

        default:
          return false;
      }
    },
    [leaseForm.values, selectedProperty]
  );

  const isTabCompleted = useCallback(
    (tabId: string): boolean =>
      areTabFieldsFilled(tabId) && !tabsWithIssues.has(tabId as LeaseTabId),
    [areTabFieldsFilled, tabsWithIssues]
  );

  useEffect(() => {
    if (mode === FORM_MODE.CREATE && duplicateData && !isDuplicating) {
      leaseForm.setValues({
        ...defaultLeaseFormValues,
        ...duplicateData,
      });

      if (duplicateData.property?.pid) {
        const property = properties.find(
          (p) => p.pid === duplicateData.property?.pid
        );
        setSelectedProperty(property || null);
      }
    }
  }, [mode, duplicateData, isDuplicating, properties]);

  useEffect(() => {
    if (
      mode === FORM_MODE.EDIT &&
      leaseDataResponse?.lease &&
      !isLoadingEdit &&
      properties.length > 0
    ) {
      const transformedData = transformLeaseForEdit(leaseDataResponse.lease);

      let propertyHasUnits = false;
      if (transformedData.property?.pid) {
        const property = properties.find(
          (p) => p.pid === transformedData.property?.pid
        );
        setSelectedProperty(property || null);
        propertyHasUnits = Boolean(
          property?.units && property.units.length > 0
        );
      }

      const formValues: Partial<LeaseFormValues> = {
        ...defaultLeaseFormValues,
        ...transformedData,
        property: {
          pid: transformedData.property?.pid || "",
          address: transformedData.property?.address,
          puid: transformedData.property?.puid,
          propertyType: transformedData.property?.propertyType,
          managedBy: transformedData.property?.managedBy,
          hasUnits: propertyHasUnits,
        },
      };

      leaseForm.setValues(formValues);
      setOriginalValues(formValues as LeaseFormValues);

      leaseForm.resetDirty();
    }
  }, [mode, leaseDataResponse, isLoadingEdit, properties]);

  useEffect(() => {
    if (hasAttemptedSubmit) {
      leaseForm.validate();
    }

    if (mode === FORM_MODE.EDIT && leaseForm.isDirty()) {
      setShowPreview(false);
    }
  }, [mode, hasAttemptedSubmit, leaseForm.values]);

  // Plans without e-signature can only sign manually — the Signature tab is
  // hidden, so new (and duplicated) leases are pinned to manual signing.
  // EDIT keeps the stored method: the API still allows an existing
  // electronic lease after a downgrade.
  const { signingMethod } = leaseForm.values;
  useEffect(() => {
    if (
      mode === FORM_MODE.CREATE &&
      !canUseESignature &&
      signingMethod !== SigningMethodEnum.MANUAL
    ) {
      leaseForm.setFieldValue("signingMethod", SigningMethodEnum.MANUAL);
    }
  }, [mode, canUseESignature, signingMethod]);

  // ── Smart defaults — auto-fill downstream fields from Lease Terms ─────────
  // Same pattern as the property → rent/deposit auto-fill above.
  // Only applies in CREATE mode; EDIT mode preserves existing data.
  const { startDate, endDate } = leaseForm.values.duration;
  const leaseType = leaseForm.values.type;

  useEffect(() => {
    if (mode !== FORM_MODE.CREATE || !startDate) return;
    const start = new Date(startDate);
    if (isNaN(start.getTime())) return;

    // Fixed-term → 1st of month (industry standard)
    // Month-to-month → same day as lease start
    const suggestedDay =
      leaseType === LeaseTypeEnum.MONTH_TO_MONTH ? start.getDate() : 1;

    // Only set if still at the initial default
    if (
      leaseForm.values.fees.rentDueDay ===
      defaultLeaseFormValues.fees.rentDueDay
    ) {
      leaseForm.setFieldValue("fees.rentDueDay", suggestedDay);
    }
  }, [startDate, leaseType, mode, leaseForm.values.fees.rentDueDay]);

  useEffect(() => {
    if (mode !== FORM_MODE.CREATE || !startDate || !endDate) return;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return;

    const months = differenceInMonths(end, start);
    if (months <= 0) return;

    const noticePeriod = months <= 12 ? 30 : months <= 24 ? 60 : 90;
    const defaults = defaultLeaseFormValues.renewalOptions;

    // Only set fields still at their initial default (0)
    if (
      leaseForm.values.renewalOptions?.noticePeriodDays ===
      defaults?.noticePeriodDays
    ) {
      leaseForm.setFieldValue("renewalOptions.noticePeriodDays", noticePeriod);
    }
    if (
      leaseForm.values.renewalOptions?.renewalTermMonths ===
      defaults?.renewalTermMonths
    ) {
      leaseForm.setFieldValue("renewalOptions.renewalTermMonths", months);
    }
    if (
      leaseForm.values.renewalOptions?.daysBeforeExpiryToGenerateRenewal ===
      defaults?.daysBeforeExpiryToGenerateRenewal
    ) {
      leaseForm.setFieldValue(
        "renewalOptions.daysBeforeExpiryToGenerateRenewal",
        noticePeriod + 15
      );
    }
    // Auto-send is an e-signature feature — leave it unset for other plans so
    // the hidden field can't fail the "auto-send ≤ generate" validation.
    if (
      canUseESignature &&
      leaseForm.values.renewalOptions?.daysBeforeExpiryToAutoSendSignature ===
        defaults?.daysBeforeExpiryToAutoSendSignature
    ) {
      leaseForm.setFieldValue(
        "renewalOptions.daysBeforeExpiryToAutoSendSignature",
        noticePeriod
      );
    }
  }, [
    startDate,
    endDate,
    mode,
    canUseESignature,
    leaseForm.values.renewalOptions?.noticePeriodDays,
    leaseForm.values.renewalOptions?.renewalTermMonths,
    leaseForm.values.renewalOptions?.daysBeforeExpiryToGenerateRenewal,
    leaseForm.values.renewalOptions?.daysBeforeExpiryToAutoSendSignature,
  ]);

  // Compute hint text for auto-filled fields (pure derivation, no state)
  const getAutoFillHint = useCallback(
    (field: string): string | null => {
      if (mode !== FORM_MODE.CREATE) return null;

      switch (field) {
        case "fees.rentDueDay": {
          if (!startDate) return null;
          const expectedDay =
            leaseType === LeaseTypeEnum.MONTH_TO_MONTH
              ? new Date(startDate).getDate()
              : 1;
          if (leaseForm.values.fees.rentDueDay !== expectedDay) return null;
          return leaseType === LeaseTypeEnum.MONTH_TO_MONTH
            ? "Based on lease start date"
            : "Default: 1st of the month";
        }
        case "renewalOptions.noticePeriodDays":
          return leaseForm.values.renewalOptions?.noticePeriodDays ===
            defaultLeaseFormValues.renewalOptions?.noticePeriodDays
            ? null
            : "Based on lease duration";
        case "renewalOptions.renewalTermMonths":
          return leaseForm.values.renewalOptions?.renewalTermMonths ===
            defaultLeaseFormValues.renewalOptions?.renewalTermMonths
            ? null
            : "Matches original lease duration";
        case "renewalOptions.daysBeforeExpiryToGenerateRenewal":
          return leaseForm.values.renewalOptions
            ?.daysBeforeExpiryToGenerateRenewal ===
            defaultLeaseFormValues.renewalOptions
              ?.daysBeforeExpiryToGenerateRenewal
            ? null
            : "Notice period + 15 day buffer";
        case "renewalOptions.daysBeforeExpiryToAutoSendSignature":
          return leaseForm.values.renewalOptions
            ?.daysBeforeExpiryToAutoSendSignature ===
            defaultLeaseFormValues.renewalOptions
              ?.daysBeforeExpiryToAutoSendSignature
            ? null
            : "Matches notice period";
        default:
          return null;
      }
    },
    [
      mode,
      startDate,
      leaseType,
      leaseForm.values.fees.rentDueDay,
      leaseForm.values.renewalOptions?.noticePeriodDays,
      leaseForm.values.renewalOptions?.renewalTermMonths,
      leaseForm.values.renewalOptions?.daysBeforeExpiryToGenerateRenewal,
      leaseForm.values.renewalOptions?.daysBeforeExpiryToAutoSendSignature,
    ]
  );

  const accordionItems: AccordionItem[] = useMemo(
    () => [
      {
        id: "property",
        label: "Property & Unit",
        subtitle: "Select property and unit",
        icon: <Icon name="bx-building" />,
        hasError: hasTabErrors("property"),
        isCompleted: isTabCompleted("property"),
        content: (
          <PropertySelectionTab
            cuid={cuid}
            leaseForm={leaseForm}
            handleOnChange={handleOnChange}
            propertyOptions={propertyOptions}
            unitOptions={unitOptions}
            selectedProperty={selectedProperty}
            isLoading={isLoadingProperties}
            filteredProperties={filteredProperties}
            filteredCount={filteredCount}
            managerOptions={managerOptions}
            isLoadingManagers={isLoadingManagers}
            isLimitedEdit={isLimitedEdit}
          />
        ),
      },
      {
        id: "tenant",
        label: "Tenant Information",
        subtitle: "Select or invite tenant",
        icon: <Icon name="bx-user" />,
        hasError: hasTabErrors("tenant"),
        isCompleted: isTabCompleted("tenant"),
        content: (
          <TenantInfoTab
            leaseForm={leaseForm}
            handleOnChange={handleOnChange}
            tenantOptions={tenantOptions}
            tenantSelectionType={tenantSelectionType}
            isLoadingTenants={isLoadingTenants}
            onTenantSelectionTypeChange={handleTenantSelectionTypeChange}
            disableFields={mode === FORM_MODE.EDIT}
          />
        ),
      },
      {
        id: "lease-terms",
        label: "Lease Terms",
        subtitle: "Define lease duration and terms",
        icon: <Icon name="bx-file-blank" />,
        hasError: hasTabErrors("leaseTerms"),
        isCompleted: isTabCompleted("leaseTerms"),
        content: (
          <LeaseTermsTab
            leaseForm={leaseForm}
            handleOnChange={handleOnChange}
            cuid={cuid}
            isLimitedEdit={isLimitedEdit}
            onAutoAdjust={recordAutoAdjustments}
            annualRentAllowed={!!selectedProperty?.annualRentAllowed}
          />
        ),
      },
      {
        id: "financial",
        label: "Financial Details",
        subtitle: "Set rent, deposits, and fees",
        icon: <Icon name="bx-dollar-circle" />,
        hasError: hasTabErrors("financial"),
        isCompleted: isTabCompleted("financial"),
        content: (
          <FinancialDetailsTab
            leaseForm={leaseForm}
            handleOnChange={handleOnChange}
            isLimitedEdit={isLimitedEdit}
            getAutoFillHint={getAutoFillHint}
          />
        ),
      },
      ...(canUseESignature
        ? [
            {
              id: "signature",
              label: "Signature Settings",
              subtitle: "Configure signing method",
              icon: <Icon name="bx-pen" />,
              hasError: hasTabErrors("signature"),
              isCompleted: isTabCompleted("signature"),
              content: (
                <SignatureTab
                  leaseForm={leaseForm}
                  handleOnChange={handleOnChange}
                  isLimitedEdit={isLimitedEdit}
                />
              ),
            },
          ]
        : []),
      ...(permissions.isAdmin
        ? [
            {
              id: "renewalOptions",
              label: "Renewal Options",
              subtitle: "Configure renewal automation (Admin)",
              icon: <Icon name="bx-refresh" />,
              hasError: hasTabErrors("renewalOptions"),
              isCompleted: isTabCompleted("renewalOptions"),
              content: (
                <RenewalOptionsTab
                  leaseForm={leaseForm}
                  handleOnChange={handleOnChange}
                  getAutoFillHint={getAutoFillHint}
                  canAutoSendSignature={canUseESignature}
                />
              ),
            },
          ]
        : []),
      {
        id: "additional",
        label: "Additional Terms",
        subtitle: "Utilities, pet policy, notes",
        icon: <Icon name="bx-cog" />,
        hasError: hasTabErrors("additional"),
        isCompleted: isTabCompleted("additional"),
        content: (
          <AdditionalTermsTab
            leaseForm={leaseForm}
            handleOnChange={handleOnChange}
            handleUtilityToggle={handleUtilityToggle}
          />
        ),
      },
      {
        id: "cotenants",
        label: "Co-Tenants",
        subtitle: "Add additional tenants (optional)",
        icon: <Icon name="bx-group" />,
        hasError: hasTabErrors("cotenants"),
        isCompleted: isTabCompleted("cotenants"),
        content: (
          <CoTenantsTab
            leaseForm={leaseForm}
            handleCoTenantChange={handleCoTenantChange}
            addCoTenant={addCoTenant}
            removeCoTenant={removeCoTenant}
            isLimitedEdit={isLimitedEdit}
          />
        ),
      },
      {
        id: "documents",
        label: "Documents",
        subtitle: "Upload lease documents",
        icon: <Icon name="bx-file" />,
        hasError: hasTabErrors("documents"),
        isCompleted: isTabCompleted("documents"),
        content: (
          <DocumentsTab
            leaseForm={leaseForm}
            pendingMediaKey={getLeaseMediaKey(
              cuid,
              mode === FORM_MODE.EDIT ? luid : undefined
            )}
            existingDocuments={
              mode === FORM_MODE.EDIT
                ? (((leaseDataResponse as any)?.documents ??
                    []) as LeaseDocumentItem[])
                : []
            }
          />
        ),
      },
      {
        id: "notes",
        label: "Internal Notes",
        subtitle: "Add internal notes (optional)",
        icon: <Icon name="bx-note" />,
        hasError: false,
        isCompleted: true,
        content: <LeaseNotesTab leaseForm={leaseForm} />,
      },
    ],
    [
      cuid,
      leaseForm,
      handleOnChange,
      propertyOptions,
      unitOptions,
      selectedProperty,
      isLoadingProperties,
      filteredProperties,
      filteredCount,
      tenantOptions,
      tenantSelectionType,
      isLoadingTenants,
      handleTenantSelectionTypeChange,
      handleCoTenantChange,
      addCoTenant,
      removeCoTenant,
      handleUtilityToggle,
      hasTabErrors,
      isTabCompleted,
      permissions.isAdmin,
      canUseESignature,
      isLimitedEdit,
    ]
  );

  const isFormValid = validationIssues.length === 0;

  // Every visible section has its required fields filled in — the point where a user
  // expects Create to work, so only then is a remaining rule worth calling out
  const allSectionsFilled = useMemo(
    () =>
      accordionItems.every((item) => {
        const tabId = (Object.keys(LEASE_TAB_SECTION_IDS) as LeaseTabId[]).find(
          (key) => LEASE_TAB_SECTION_IDS[key] === item.id
        );
        return !tabId || areTabFieldsFilled(tabId);
      }),
    [accordionItems, areTabFieldsFilled]
  );

  // Sections that still block the Create button, with the first problem in each —
  // empty until every section looks filled in (unchecked sections already show what's left).
  // Errors that map to no tab (form-level refines) share one "Other details" entry
  const incompleteSections = useMemo(() => {
    if (!allSectionsFilled) return [];
    const seen = new Set<string>();
    return validationIssues.flatMap((issue) => {
      const tabKey = issue.tabId ?? "other";
      if (seen.has(tabKey)) return [];
      seen.add(tabKey);
      const sectionId = issue.tabId ? LEASE_TAB_SECTION_IDS[issue.tabId] : null;
      const section = accordionItems.find((item) => item.id === sectionId);
      return [
        {
          sectionId: section ? sectionId : null,
          label: (section?.label as string) ?? "Other details",
          message: issue.message,
        },
      ];
    });
  }, [validationIssues, accordionItems, allSectionsFilled]);

  return {
    leaseForm,
    isFormValid,
    incompleteSections,
    setHasAttemptedSubmit,
    accordionItems,
    isLoadingProperties,
    isLoadingTenants,
    isDuplicating: mode === FORM_MODE.CREATE ? isDuplicating : false,
    duplicateSource: mode === FORM_MODE.CREATE ? duplicateSource : null,
    duplicateError: mode === FORM_MODE.CREATE ? duplicateError : null,
    isEditing: mode === FORM_MODE.EDIT,
    editLuid: mode === FORM_MODE.EDIT ? luid : null,
    isLoadingEdit: mode === FORM_MODE.EDIT ? isLoadingEdit : false,
    editError:
      mode === FORM_MODE.EDIT && isEditError
        ? "Failed to load lease data"
        : null,
    hasUnsavedChanges: mode === FORM_MODE.EDIT ? leaseForm.isDirty() : false,
    originalValues: mode === FORM_MODE.EDIT ? originalValues : null,
    leaseStatus:
      mode === FORM_MODE.EDIT ? leaseDataResponse?.lease?.status : null,
    leaseData: mode === FORM_MODE.EDIT ? leaseDataResponse?.lease : null,
    existingDocuments:
      mode === FORM_MODE.EDIT
        ? (((leaseDataResponse as any)?.documents ?? []) as LeaseDocumentItem[])
        : ([] as LeaseDocumentItem[]),
    isLimitedEdit,
    html: mode === FORM_MODE.EDIT && showPreview ? previewHtml : "",
    isLoadingPreview: mode === FORM_MODE.EDIT ? isLoadingPreview : false,
    handlePreviewClick,
    clearPreview,
    properties,
    propertyOptions,
    unitOptions,
    selectedProperty,
    filteredProperties,
    filteredCount,
    availableTenants,
    tenantOptions,
    tenantSelectionType,
    handleOnChange,
    handleTenantSelectionTypeChange,
    handleCoTenantChange,
    addCoTenant,
    removeCoTenant,
    handleUtilityToggle,
    hasTabErrors,
    isTabCompleted,
    confirmAutoAdjustments,
    autoAdjustmentsConfirm,
  };
}

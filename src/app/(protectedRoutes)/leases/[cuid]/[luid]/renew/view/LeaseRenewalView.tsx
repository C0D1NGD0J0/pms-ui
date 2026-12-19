"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { getFormIssues } from "@utils/formIssues";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { AccordionContainer } from "@components/Accordion";
import { UseFormReturnType, useForm } from "@mantine/form";
import { FormIssuesSummary } from "@components/FormIssuesSummary";
import { useFormChangeHandler } from "@hooks/useFormChangeHandler";
import { leaseRenewalSchema } from "@validations/lease.validations";
import type { LeaseRentGuideline } from "@interfaces/lease.interface";
import { LeaseDetailData, LeaseFormValues } from "@interfaces/lease.interface";
import { useAutoAdjustmentsConfirm } from "@leases/hooks/useAutoAdjustmentsConfirm";
import {
  ComplianceDrawerTrigger,
  ComplianceDrawer,
} from "@components/Compliance";
import {
  centsToDollarAmount,
  dollarsToCents,
  formatCurrency,
} from "@utils/index";
import {
  AutoAdjustmentsConfirmModal,
  ScheduleRenewalModal,
  FinancialDetailsTab,
  RenewalSummaryCard,
  AdditionalTermsTab,
  LeaseTermsTab,
} from "@leases/components";

interface LeaseRenewalViewProps {
  cuid: string;
  luid: string;
  renewalInitialValues: LeaseFormValues;
  // The lease being renewed (amounts in cents); null until it loads
  currentLease: LeaseDetailData | null;
  isSubmitting: boolean;
  // An existing draft renewal is reviewed read-only and approved for signature
  isDraftRenewal: boolean;
  rentGuideline?: LeaseRentGuideline | null;
  handleCreateRenewal: (data: LeaseFormValues) => void;
  handleApproveRenewal: () => void;
  handleCancel: () => void;
}

// leaseRenewalSchema fields shown in each accordion section
const RENEWAL_SECTION_FIELDS: Record<string, string[]> = {
  "lease-terms": ["duration", "type"],
  "financial-details": ["fees"],
  "additional-terms": ["petPolicy"],
};

export function LeaseRenewalView({
  cuid,
  renewalInitialValues,
  currentLease,
  isSubmitting,
  isDraftRenewal,
  rentGuideline,
  handleCreateRenewal,
  handleApproveRenewal,
  handleCancel,
}: LeaseRenewalViewProps) {
  const t = useTranslations("leases");
  const tc = useTranslations("common.actions");
  const tCompliance = useTranslations("compliance");
  const [showScheduleModal, setShowScheduleModal] = React.useState(false);
  const [pendingFormData, setPendingFormData] =
    React.useState<LeaseFormValues | null>(null);
  const [isComplianceOpen, setIsComplianceOpen] = React.useState(false);
  const [hasSeenCompliance, setHasSeenCompliance] = React.useState(false);

  const renewalForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  > = useForm<LeaseFormValues>({
    initialValues: renewalInitialValues,
    validateInputOnBlur: true,
    validateInputOnChange: false,
    validate: zod4Resolver(leaseRenewalSchema),
  });

  // Schedule stays clickable and validates on submit; a failed submit lists what's
  // wrong (previously it only logged to the console, so the click seemed to do nothing)
  const [hasFailedSubmit, setHasFailedSubmit] = React.useState(false);
  const [openSectionId, setOpenSectionId] = React.useState("lease-terms");

  // Details a frequency change filled in or changed are confirmed in a popup first —
  // the same hook as lease create and edit
  const {
    recordAutoAdjustments,
    confirmAutoAdjustments,
    autoAdjustmentsConfirm,
  } = useAutoAdjustmentsConfirm();

  const handleSubmit = renewalForm.onSubmit(
    (values) => {
      setHasFailedSubmit(false);
      setPendingFormData(values);
      confirmAutoAdjustments(() => setShowScheduleModal(true));
    },
    () => setHasFailedSubmit(true)
  );

  const handleConfirmSchedule = () => {
    if (pendingFormData) {
      handleCreateRenewal(pendingFormData);
      setShowScheduleModal(false);
      setPendingFormData(null);
    }
  };

  const handleCancelSchedule = () => {
    setShowScheduleModal(false);
    setPendingFormData(null);
  };

  const { handleOnChange, handleUtilityToggle } =
    useFormChangeHandler(renewalForm);

  // Validation tracking for accordion checkmarks
  const isTabCompleted = React.useCallback(
    (tabId: string): boolean => {
      const values = renewalForm.values;

      switch (tabId) {
        case "lease-terms":
          return !!(values.duration?.startDate && values.duration?.endDate);

        case "financial-details":
          return !!(values.fees?.rentAmount && values.fees.rentAmount > 0);

        case "additional-terms":
          return true; // Optional section

        default:
          return false;
      }
    },
    [renewalForm.values]
  );

  const accordionItems = React.useMemo(
    () => [
      {
        id: "lease-terms",
        label: t("renewal.leaseTerms"),
        isCompleted: isTabCompleted("lease-terms"),
        content: (
          <div inert={isDraftRenewal}>
            <LeaseTermsTab
              cuid={cuid}
              leaseForm={renewalForm}
              handleOnChange={handleOnChange}
              onAutoAdjust={recordAutoAdjustments}
              annualRentAllowed={
                !!renewalInitialValues.property?.annualRentAllowed
              }
            />
          </div>
        ),
      },
      {
        id: "financial-details",
        label: t("renewal.financialDetails"),
        isCompleted: isTabCompleted("financial-details"),
        content: (
          <div inert={isDraftRenewal}>
            <FinancialDetailsTab
              leaseForm={renewalForm}
              handleOnChange={handleOnChange}
            />
          </div>
        ),
      },
      {
        id: "additional-terms",
        label: "Pet Policy",
        isCompleted: isTabCompleted("additional-terms"),
        content: (
          <div inert={isDraftRenewal}>
            <AdditionalTermsTab
              leaseForm={renewalForm}
              handleOnChange={handleOnChange}
              handleUtilityToggle={handleUtilityToggle}
            />
          </div>
        ),
      },
    ],
    [
      isTabCompleted,
      renewalForm,
      handleOnChange,
      handleUtilityToggle,
      isDraftRenewal,
      t,
    ]
  );

  // Memoize props to prevent unnecessary re-renders of RenewalSummaryCard
  // "Current" is the lease as it is now; the form holds the proposed renewal
  const currentLeaseSummary = React.useMemo(
    () => ({
      ...renewalInitialValues,
      ...(currentLease && {
        duration: currentLease.duration,
        fees: {
          ...renewalInitialValues.fees,
          rentAmount: centsToDollarAmount(currentLease.fees.rentAmount),
        },
      }),
    }),
    [renewalInitialValues, currentLease]
  );

  const renewalSummaryProps = React.useMemo(
    () => ({
      renewalLease: currentLeaseSummary as any,
      newRent: renewalForm.values.fees?.rentAmount,
      newStartDate: renewalForm.values.duration?.startDate as string,
      newEndDate: renewalForm.values.duration?.endDate as string,
    }),
    [
      currentLeaseSummary,
      renewalForm.values.fees?.rentAmount,
      renewalForm.values.duration?.startDate,
      renewalForm.values.duration?.endDate,
    ]
  );

  const proposedRent = renewalForm.values.fees?.rentAmount ?? 0;
  const exceedsGuideline =
    !!rentGuideline && proposedRent > rentGuideline.maxAllowedRent;
  const complianceAttention = exceedsGuideline && !hasSeenCompliance;

  // Advisory only — the renewal is never blocked for an over-guideline rent.
  const renewalCurrency = renewalForm.values.fees?.currency || "USD";
  const guidelineWarning =
    exceedsGuideline && rentGuideline
      ? {
          message: tCompliance("rentAboveGuideline", {
            proposed: formatCurrency(
              dollarsToCents(proposedRent),
              renewalCurrency
            ),
            max: formatCurrency(
              dollarsToCents(rentGuideline.maxAllowedRent),
              renewalCurrency
            ),
            percentage: rentGuideline.guidelinePercentage,
            year: rentGuideline.year,
          }),
        }
      : null;

  const openCompliance = () => {
    setIsComplianceOpen(true);
    setHasSeenCompliance(true);
  };

  return (
    <div className="page-container">
      <div className="page add-lease">
        <PageHeader
          title={`${t(isDraftRenewal ? "renewal.reviewTitle" : "renewal.title")}: ${renewalInitialValues.leaseNumber}`}
          headerBtn={
            <div className="flex-row">
              <Button
                label={tc("back")}
                className="btn btn-outline"
                onClick={handleCancel}
                disabled={isSubmitting}
                icon={<Icon name="bx-arrow-back" />}
              />
              {rentGuideline && (
                <ComplianceDrawerTrigger
                  onClick={openCompliance}
                  attention={complianceAttention}
                />
              )}
            </div>
          }
        />

        <RenewalSummaryCard {...renewalSummaryProps} />

        {isDraftRenewal && (
          <p className="text-muted">{t("renewal.reviewNotice")}</p>
        )}

        <div className="resource-form">
          <Form
            id="lease-renewal-form"
            onSubmit={handleSubmit}
            disabled={isSubmitting}
          >
            <AccordionContainer
              items={accordionItems}
              showSidebar={true}
              defaultActiveId={openSectionId}
              ariaLabel="Lease renewal form sections"
              onChange={setOpenSectionId}
              showPreviewDrawer={false}
            />

            {!isDraftRenewal && (
              <div className="form-actions">
                <Button
                  className="btn btn-outline"
                  label={tc("cancel")}
                  icon={<Icon name="bx-x" />}
                  onClick={handleCancel}
                  disabled={isSubmitting}
                />
                <FormIssuesSummary
                  issues={
                    hasFailedSubmit
                      ? getFormIssues(
                          renewalForm.errors,
                          accordionItems.map((item) => ({
                            id: item.id,
                            label: item.label as string,
                            fields: RENEWAL_SECTION_FIELDS[item.id] ?? [],
                          }))
                        )
                      : []
                  }
                  onGoToSection={setOpenSectionId}
                  action="schedule this renewal"
                >
                  <Button
                    className="btn btn-primary"
                    label={
                      isSubmitting
                        ? t("renewal.scheduling")
                        : t("renewal.scheduleRenewal")
                    }
                    icon={
                      <i
                        className={
                          isSubmitting
                            ? "bx bx-loader-alt bx-spin"
                            : "bx bx-calendar-check"
                        }
                      ></i>
                    }
                    type="submit"
                    disabled={isSubmitting}
                  />
                </FormIssuesSummary>
              </div>
            )}
          </Form>

          {isDraftRenewal && (
            <div className="form-actions">
              <Button
                className="btn btn-outline"
                label={tc("cancel")}
                icon={<Icon name="bx-x" />}
                onClick={handleCancel}
                disabled={isSubmitting}
              />
              <Button
                className="btn btn-primary"
                label={
                  isSubmitting
                    ? t("renewal.approving")
                    : t("renewal.approveRenewal")
                }
                icon={
                  <Icon
                    name={isSubmitting ? "bx-loader-alt bx-spin" : "bx-check"}
                  />
                }
                onClick={handleApproveRenewal}
                disabled={isSubmitting}
              />
            </div>
          )}

          <p className="form-legal-disclaimer">{t("legalDisclaimer")}</p>
        </div>
      </div>

      <ScheduleRenewalModal
        isOpen={showScheduleModal}
        onClose={handleCancelSchedule}
        onConfirm={handleConfirmSchedule}
        renewalLease={renewalInitialValues as any}
        newStartDate={renewalForm.values.duration?.startDate as string}
        newEndDate={renewalForm.values.duration?.endDate as string}
        isLoading={isSubmitting}
        guidelineWarning={guidelineWarning}
      />

      <AutoAdjustmentsConfirmModal {...autoAdjustmentsConfirm} />

      {rentGuideline && (
        <ComplianceDrawer
          isOpen={isComplianceOpen}
          onClose={() => setIsComplianceOpen(false)}
          data={{
            guidelineYear: rentGuideline.year,
            guidelinePercentage: rentGuideline.guidelinePercentage,
            exemptionNote: rentGuideline.exemptionNote,
            currentRent: dollarsToCents(rentGuideline.currentRent),
            maxAllowedRent: dollarsToCents(rentGuideline.maxAllowedRent),
            proposedRent: dollarsToCents(proposedRent),
            currency: renewalForm.values.fees?.currency || "USD",
            forms: rentGuideline.rentIncreaseForm
              ? [
                  {
                    code: rentGuideline.rentIncreaseForm.code,
                    name: rentGuideline.rentIncreaseForm.name,
                    url: rentGuideline.rentIncreaseForm.url,
                    description: rentGuideline.rentIncreaseForm.description,
                    context: "rentIncrease",
                  },
                ]
              : [],
          }}
        />
      )}
    </div>
  );
}

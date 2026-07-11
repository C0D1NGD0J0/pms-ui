"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { zodResolver } from "mantine-form-zod-resolver";
import { AccordionContainer } from "@components/Accordion";
import { UseFormReturnType, useForm } from "@mantine/form";
import { LeaseFormValues } from "@interfaces/lease.interface";
import { useFormChangeHandler } from "@hooks/useFormChangeHandler";
import { leaseRenewalSchema } from "@validations/lease.validations";
import {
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
  isSubmitting: boolean;
  handleCreateRenewal: (data: LeaseFormValues) => void;
  handleCancel: () => void;
}

export function LeaseRenewalView({
  cuid,
  renewalInitialValues,
  isSubmitting,
  handleCreateRenewal,
  handleCancel,
}: LeaseRenewalViewProps) {
  const t = useTranslations("leases");
  const tc = useTranslations("common.actions");
  const [showScheduleModal, setShowScheduleModal] = React.useState(false);
  const [pendingFormData, setPendingFormData] =
    React.useState<LeaseFormValues | null>(null);

  const renewalForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  > = useForm<LeaseFormValues>({
    initialValues: renewalInitialValues,
    validateInputOnBlur: true,
    validateInputOnChange: false,
    validate: zodResolver(leaseRenewalSchema),
  });

  const handleSubmit = renewalForm.onSubmit(
    (values) => {
      setPendingFormData(values);
      setShowScheduleModal(true);
    },
    (errors) => {
      console.error("Form validation failed", errors);
    }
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
          <LeaseTermsTab
            cuid={cuid}
            leaseForm={renewalForm}
            handleOnChange={handleOnChange}
          />
        ),
      },
      {
        id: "financial-details",
        label: t("renewal.financialDetails"),
        isCompleted: isTabCompleted("financial-details"),
        content: (
          <FinancialDetailsTab
            leaseForm={renewalForm}
            handleOnChange={handleOnChange}
          />
        ),
      },
      {
        id: "additional-terms",
        label: "Pet Policy",
        isCompleted: isTabCompleted("additional-terms"),
        content: (
          <AdditionalTermsTab
            leaseForm={renewalForm}
            handleOnChange={handleOnChange}
            handleUtilityToggle={handleUtilityToggle}
          />
        ),
      },
    ],
    [isTabCompleted, renewalForm, handleOnChange, handleUtilityToggle, t]
  );

  // Memoize props to prevent unnecessary re-renders of RenewalSummaryCard
  const renewalSummaryProps = React.useMemo(
    () => ({
      renewalLease: renewalForm.values as any,
      newRent: renewalForm.values.fees?.rentAmount,
      newStartDate: renewalForm.values.duration?.startDate as string,
      newEndDate: renewalForm.values.duration?.endDate as string,
    }),
    [
      renewalForm.values.fees?.rentAmount,
      renewalForm.values.duration?.startDate,
      renewalForm.values.duration?.endDate,
    ]
  );

  return (
    <div className="page-container">
      <div className="page add-lease">
        <PageHeader
          title={`${t("renewal.title")}: ${renewalInitialValues.leaseNumber}`}
          headerBtn={
            <Button
              label={tc("back")}
              className="btn btn-outline"
              onClick={handleCancel}
              disabled={isSubmitting}
              icon={<Icon name="bx-arrow-back" />}
            />
          }
        />

        <RenewalSummaryCard {...renewalSummaryProps} />

        <div className="resource-form">
          <Form
            id="lease-renewal-form"
            onSubmit={handleSubmit}
            disabled={isSubmitting}
          >
            <AccordionContainer
              items={accordionItems}
              showSidebar={true}
              defaultActiveId="lease-terms"
              ariaLabel="Lease renewal form sections"
              onChange={() => {}}
              showPreviewDrawer={false}
            />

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
                  isSubmitting ? "Scheduling..." : t("renewal.scheduleRenewal")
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
            </div>
          </Form>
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
      />
    </div>
  );
}

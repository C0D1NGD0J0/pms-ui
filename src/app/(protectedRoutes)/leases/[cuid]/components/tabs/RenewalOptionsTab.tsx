import React from "react";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { UseFormReturnType } from "@mantine/form";
import { LeaseFormValues } from "@interfaces/lease.interface";
import {
  FormField,
  FormLabel,
  FormInput,
  Toggle,
} from "@components/FormElements";

type RenewalNumberField =
  | "noticePeriodDays"
  | "renewalTermMonths"
  | "daysBeforeExpiryToGenerateRenewal"
  | "daysBeforeExpiryToAutoSendSignature";

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleOnChange: (e: any, field?: string) => void;
  getAutoFillHint?: (field: string) => string | null;
  canAutoSendSignature?: boolean;
}

export const RenewalOptionsTab = ({
  leaseForm,
  handleOnChange,
  getAutoFillHint,
  canAutoSendSignature = true,
}: Props) => {
  const t = useTranslations("leases.renewalOptions");
  const renewalOptions = leaseForm.values.renewalOptions;
  const autoRenew = renewalOptions?.autoRenew || false;

  const fieldText: Record<
    RenewalNumberField,
    { label: string; tooltip: string }
  > = {
    noticePeriodDays: {
      label: t("noticePeriodDays"),
      tooltip: t("noticePeriodDaysTooltip"),
    },
    renewalTermMonths: {
      label: t("renewalTermMonths"),
      tooltip: t("renewalTermMonthsTooltip"),
    },
    daysBeforeExpiryToGenerateRenewal: {
      label: t("generateRenewalDays"),
      tooltip: t("generateRenewalDaysTooltip"),
    },
    daysBeforeExpiryToAutoSendSignature: {
      label: t("autoSendSignatureDays"),
      tooltip: t("autoSendSignatureDaysTooltip"),
    },
  };

  const renderNumberField = (
    field: RenewalNumberField,
    placeholderValue: number,
    max: number
  ) => {
    const path = `renewalOptions.${field}`;
    const hint = getAutoFillHint?.(path);
    return (
      <FormField
        error={{
          msg: (leaseForm.errors[path] as string) || "",
          touched: leaseForm.isTouched(path),
        }}
      >
        <FormLabel
          htmlFor={field}
          label={fieldText[field].label}
          tooltip={fieldText[field].tooltip}
        />
        <FormInput
          id={field}
          name={path}
          type="number"
          onChange={handleOnChange}
          placeholder={t("placeholderDays", { days: placeholderValue })}
          value={renewalOptions?.[field]?.toString() || ""}
          hasError={!!leaseForm.errors[path]}
          min="1"
          max={String(max)}
        />
        {hint && <span className="field-hint">{hint}</span>}
      </FormField>
    );
  };

  const generateDays = renewalOptions?.daysBeforeExpiryToGenerateRenewal || "X";
  const sendDays = renewalOptions?.daysBeforeExpiryToAutoSendSignature || "X";

  return (
    <>
      <Banner
        type="info"
        icon="bx-info-circle"
        title={t("adminBannerTitle")}
        description={t("adminBannerDescription")}
        className="mb-4"
      />

      <div className="mb-4">
        <h4 className="mb-2">{t("settingsHeading")}</h4>
        <div className="toggle-container">
          <div className="toggle-label">
            <h4>{t("autoRenewTitle")}</h4>
            <p>{t("autoRenewDescription")}</p>
          </div>
          <Toggle
            id="autoRenew"
            name="renewalOptions.autoRenew"
            initialState={autoRenew}
            onChange={(checked) =>
              handleOnChange(checked, "renewalOptions.autoRenew")
            }
          />
        </div>
      </div>

      {autoRenew && (
        <>
          <div className="mb-4">
            <h4 className="mb-2">{t("termsHeading")}</h4>
            <p className="muted mb-3">{t("termsDescription")}</p>
            <div className="form-fields">
              {renderNumberField("noticePeriodDays", 60, 365)}
              {renderNumberField("renewalTermMonths", 12, 60)}
            </div>
          </div>

          <div className="mb-4">
            <h4 className="mb-2">{t("automationHeading")}</h4>
            <p className="muted mb-3">
              {canAutoSendSignature
                ? t("automationDescription")
                : t("automationDescriptionNoSignature")}
            </p>
            <div className="form-fields">
              {renderNumberField("daysBeforeExpiryToGenerateRenewal", 90, 365)}
              {canAutoSendSignature &&
                renderNumberField(
                  "daysBeforeExpiryToAutoSendSignature",
                  60,
                  365
                )}
            </div>
          </div>

          <div className="mb-4">
            <h4 className="mb-2">{t("approvalHeading")}</h4>
            <div className="toggle-container">
              <div className="toggle-label">
                <h4>{t("autoApproveTitle")}</h4>
                <p>{t("autoApproveDescription")}</p>
              </div>
              <Toggle
                id="autoApproveRenewal"
                name="renewalOptions.autoApproveRenewal"
                initialState={renewalOptions?.autoApproveRenewal || false}
                onChange={(checked) =>
                  handleOnChange(checked, "renewalOptions.autoApproveRenewal")
                }
              />
            </div>
          </div>

          <Banner
            type="warning"
            icon="bx-time"
            title={t("timelineTitle")}
            description={
              canAutoSendSignature
                ? t("timelineWithSignature", { generateDays, sendDays })
                : t("timeline", { generateDays })
            }
          />
        </>
      )}
    </>
  );
};

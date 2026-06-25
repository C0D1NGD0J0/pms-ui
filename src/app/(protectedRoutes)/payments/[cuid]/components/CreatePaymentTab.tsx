"use client";

import { Icon } from "@components/Icon";
import { Badge } from "@components/Badge";
import React, { ChangeEvent } from "react";
import { parseISO, format } from "date-fns";
import { useTranslations } from "next-intl";
import { Skeleton } from "@components/Skeleton";
import { useTabsContext } from "@components/Tab";
import { formatCurrency } from "@utils/currencyMapper";
import {
  SearchableSelect,
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  TextArea,
  Button,
  Select,
} from "@components/FormElements";

import {
  useCreatePaymentTab,
  TEMPLATE_OPTIONS,
  PaymentTemplate,
  FeePreview,
} from "../hooks/useCreatePaymentTab";

interface CreatePaymentTabProps {
  cuid: string;
}

const LeaseFeePreview = ({
  preview,
  t,
}: {
  preview: FeePreview;
  t: ReturnType<typeof useTranslations<"payments">>;
}) => {
  return (
    <div className="lease-fee-preview">
      <div className="lease-fee-preview__header">
        <Icon name="bx-receipt" />
        <span>{t("create.estimatedInvoice")}</span>
        {preview.isProrated && (
          <Badge variant="warning" text={t("create.proRated")} />
        )}
      </div>

      <div className="lease-fee-preview__items">
        {preview.items.map((item) => (
          <div key={item.label} className="lease-fee-preview__row">
            <span className="lease-fee-preview__label">{item.label}</span>
            <span className="lease-fee-preview__amount">
              {formatCurrency(item.amount, preview.currency)}
            </span>
          </div>
        ))}
      </div>

      <div className="lease-fee-preview__divider" />

      <div className="lease-fee-preview__row lease-fee-preview__row--total">
        <span className="lease-fee-preview__label">{t("create.total")}</span>
        <span className="lease-fee-preview__amount">
          {formatCurrency(preview.total, preview.currency)}
        </span>
      </div>

      {preview.note && (
        <p className="lease-fee-preview__note">
          <Icon name="bx-info-circle" /> {preview.note}
        </p>
      )}

      {preview.isLastMonth && (
        <div className="lease-fee-preview__manual-callout">
          <Icon name="bx-edit" />
          <span>
            The online payment system always charges the standard monthly rent.
            To collect the exact prorated amount, use the{" "}
            <strong>Record Manual Payment</strong> tab with the figure above.
          </span>
        </div>
      )}
    </div>
  );
};

export const CreatePaymentTab: React.FC<CreatePaymentTabProps> = ({ cuid }) => {
  const t = useTranslations("payments");
  const tc = useTranslations("common.actions");
  const { setActiveTabId } = useTabsContext();
  const {
    form,
    template,
    selectedValue,
    dueDate,
    daysLate,
    notes,
    notifyByEmail,
    groupedOptions,
    isCreating,
    isLoadingDetail,
    feePreview,
    isFirstPayment,
    handleSubmit,
    hasMoreLeases,
    isLoadingMoreLeases,
    fetchNextLeases,
  } = useCreatePaymentTab(cuid, {
    onSuccess: () => setActiveTabId("rent-payments"),
  });

  const isLastMonth = template === "last_month";
  const showDaysLate = template === "late_fee";
  const showRentPeriodHint =
    (template === "first_month" || template === "monthly_rent") && !!dueDate;

  return (
    <div className="create-payment-tab">
      <div className="modal-notice">
        <Icon name="bx-info-circle" />
        <p>
          Request payment from your tenant. Select a template to pre-fill the
          form based on the selected lease.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Lease selector */}
        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors.selectedValue as string) ?? "",
              touched:
                form.isTouched("selectedValue") || !!form.errors.selectedValue,
            }}
          >
            <FormLabel
              htmlFor="leaseOrTenant"
              label={t("create.lease")}
              required
            />
            <SearchableSelect
              id="leaseOrTenant"
              name="leaseOrTenant"
              value={selectedValue}
              onChange={(val) => form.setFieldValue("selectedValue", val)}
              grouped
              groupedOptions={groupedOptions}
              placeholder={t("create.searchLeases")}
              disabled={isCreating}
              onLoadMore={fetchNextLeases}
              hasMore={hasMoreLeases}
              isLoadingMore={isLoadingMoreLeases}
            />
          </FormField>
        </div>

        {/* First-payment callout */}
        {selectedValue &&
          isFirstPayment &&
          (template === "first_month" || template === "monthly_rent") && (
            <div className="form-fields">
              <div className="modal-notice modal-notice--success">
                <Icon name="bx-star" />
                <p>
                  <strong>First invoice detected.</strong> The{" "}
                  <strong>First Month Bundle</strong> template has been
                  pre-selected — it includes pro-rated rent, security deposit,
                  and any applicable fees.
                </p>
              </div>
            </div>
          )}

        {/* Template selector */}
        {selectedValue && (
          <div className="form-fields">
            <FormField error={{ msg: "", touched: false }}>
              <FormLabel
                htmlFor="template"
                label={t("create.whatToCharge")}
                required
              />
              <Select
                id="template"
                name="template"
                value={template}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  form.setFieldValue(
                    "template",
                    e.target.value as PaymentTemplate
                  )
                }
                options={TEMPLATE_OPTIONS}
                disabled={isCreating}
              />
            </FormField>
          </div>
        )}

        {/* Fee preview card */}
        {selectedValue && (
          <div className="form-fields">
            {isLoadingDetail ? (
              <Skeleton type="card" paragraph={{ rows: 3 }} />
            ) : feePreview ? (
              <LeaseFeePreview preview={feePreview} t={t} />
            ) : null}
          </div>
        )}

        {/* Due date + days late */}
        <div className="form-row-2">
          <FormField
            error={{
              msg: (form.errors.dueDate as string) ?? "",
              touched: form.isTouched("dueDate") || !!form.errors.dueDate,
            }}
          >
            <FormLabel htmlFor="dueDate" label={t("create.whenDue")} required />
            <DatePicker
              id="dueDate"
              name="dueDate"
              value={dueDate}
              onChange={(val) => form.setFieldValue("dueDate", val)}
              disabled={isCreating}
              hasError={
                (!!form.errors.dueDate && form.isTouched("dueDate")) ||
                !!form.errors.dueDate
              }
              placeholder="Select due date"
              disablePastDates
            />
            <small className="field-hint">{t("create.whenDue")}</small>
          </FormField>

          {showDaysLate && (
            <FormField
              error={{
                msg: (form.errors.daysLate as string) ?? "",
                touched: form.isTouched("daysLate") || !!form.errors.daysLate,
              }}
            >
              <FormLabel
                htmlFor="daysLate"
                label={t("create.daysLate")}
                required
              />
              <FormInput
                type="number"
                id="daysLate"
                name="daysLate"
                value={daysLate}
                readOnly
                placeholder="0"
                min="0"
                disabled={isCreating}
                hasError={
                  (!!form.errors.daysLate && form.isTouched("daysLate")) ||
                  !!form.errors.daysLate
                }
              />
              <small className="field-hint">
                Auto-calculated from rent due day. Fee is a flat charge.
              </small>
            </FormField>
          )}
        </div>

        {/* Billing period hint */}
        {showRentPeriodHint && (
          <div className="form-fields">
            <div className="modal-notice">
              <Icon name="bx-calendar" />
              <span>
                {t("create.billingPeriod")}:{" "}
                <strong>{format(parseISO(dueDate), "MMMM yyyy")}</strong>
              </span>
            </div>
          </div>
        )}

        {/* Notes */}
        <div className="form-fields">
          <FormField error={{ msg: "", touched: false }}>
            <FormLabel htmlFor="notes" label={t("create.notesOptional")} />
            <TextArea
              id="notes"
              name="notes"
              rows={3}
              value={notes}
              onChange={(e) => form.setFieldValue("notes", e.target.value)}
              placeholder="Additional notes or instructions for the tenant"
              disabled={isCreating}
            />
          </FormField>
        </div>

        <div className="send-signature-info">
          <div className="info-icon">
            <Icon name="bx-bell" />
          </div>
          <p className="info-text">
            <strong>What happens next:</strong> An invoice will be created and
            the tenant will receive an in-app notification.
            {isLastMonth &&
              " For the exact prorated amount, use Record Manual Payment instead."}
          </p>
        </div>

        <div className="form-fields">
          <Checkbox
            id="notifyByEmail"
            name="notifyByEmail"
            checked={notifyByEmail}
            onChange={(e) =>
              form.setFieldValue("notifyByEmail", e.target.checked)
            }
            label={t("create.sendEmail")}
            disabled={isCreating}
          />
        </div>

        <div className="form-actions mt-4">
          <div className="btn-group">
            <Button
              type="button"
              label={tc("reset")}
              className="btn-default"
              onClick={() => form.reset()}
              icon={<Icon name="bx-refresh" />}
              disabled={isCreating}
            />
            <Button
              type="submit"
              className={isLastMonth ? "btn-default" : "btn-success"}
              label={
                isCreating
                  ? "Creating…"
                  : isLastMonth
                    ? "Create (Full Month)"
                    : t("create.createPayment")
              }
              icon={
                <i
                  className={
                    isCreating ? "bx bx-loader-alt bx-spin" : "bx bx-receipt"
                  }
                />
              }
              disabled={isCreating}
            />
          </div>
        </div>
      </form>
    </div>
  );
};

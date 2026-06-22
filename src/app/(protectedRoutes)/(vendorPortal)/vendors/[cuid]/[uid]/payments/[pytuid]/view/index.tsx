import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { PageHeader } from "@components/PageElements";
import { formatCurrency } from "@utils/currencyMapper";
import { PaymentRecord } from "@interfaces/payment.interface";
import { PAYMENT_STATUS_BADGE_MAP as STATUS_BADGE_MAP } from "@utils/statusMaps";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface VendorPaymentDetailViewProps {
  payment: PaymentRecord | null | undefined;
  isLoading: boolean;
  handleBack: () => void;
  cuid: string;
  uid: string;
}

export function VendorPaymentDetailView({
  payment,
  isLoading,
  handleBack,
  cuid,
  uid,
}: VendorPaymentDetailViewProps) {
  const t = useTranslations("vendorPortal.payments");
  if (isLoading) {
    return <Loading size="regular" description="Loading payment details..." />;
  }

  if (!payment) {
    return (
      <div className="page vendor-portal-payment-detail">
        <PageHeader
          title="Payment Not Found"
          withBreadcrumb={false}
          headerBtn={
            <Button
              label="Back to Earnings"
              className="btn btn-default"
              onClick={handleBack}
              icon={<Icon name="bx-arrow-back" />}
            />
          }
        />
      </div>
    );
  }

  const badge = STATUS_BADGE_MAP[payment.status] ?? {
    status: "inactive" as const,
    label: payment.status,
  };

  const jobTitle = payment.lineItems?.length
    ? payment.lineItems.map((i) => i.description).join(", ")
    : payment.description?.replace(/^\[.*?\]\s*/, "") || null;

  const hasPropertyInfo = !!(
    payment.property?.name || payment.property?.address
  );
  const srPath = payment.maintenanceRequestUid
    ? `/vendors/${cuid}/${uid}/service-requests/${payment.maintenanceRequestUid}`
    : null;

  return (
    <div className="page payment-detail-page vendor-portal-payment-detail">
      <PageHeader
        title={`Invoice ${payment.invoiceNumber}`}
        subtitle={jobTitle ?? undefined}
        withBreadcrumb={false}
        headerBtn={
          <div className="header-actions">
            {srPath && (
              <Link href={srPath}>
                <Button
                  label="View Service Request"
                  className="btn btn-outline"
                  type="button"
                  icon={<Icon name="bx-link-external" />}
                />
              </Link>
            )}
            <Button
              label="Back to Earnings"
              className="btn btn-default"
              onClick={handleBack}
              icon={<Icon name="bx-arrow-back" />}
            />
          </div>
        }
      />

      <div className="flex-row">
        <PanelsWrapper>
          {/* Payment Summary */}
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Payment Summary" }} />
            <PanelContent>
              <div className="detail-grid">
                <div className="detail-row">
                  <span className="detail-label">{t("status")}</span>
                  <span className="detail-value">
                    <StatusBadge status={badge.status}>
                      {badge.label}
                    </StatusBadge>
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Invoice</span>
                  <span className="detail-value">{payment.invoiceNumber}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Type</span>
                  <span className="detail-value">
                    {payment.paymentType
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (c) => c.toUpperCase())}
                  </span>
                </div>
                {payment.dueDate && (
                  <div className="detail-row">
                    <span className="detail-label">Due Date</span>
                    <span className="detail-value">
                      {formatDate(payment.dueDate, {
                        displayFormat: "shortMonth",
                      })}
                    </span>
                  </div>
                )}
                {payment.paidAt && (
                  <div className="detail-row">
                    <span className="detail-label">{t("paidOn")}</span>
                    <span className="detail-value">
                      {formatDate(payment.paidAt, {
                        displayFormat: "shortMonth",
                      })}
                    </span>
                  </div>
                )}
                {srPath && (
                  <div className="detail-row">
                    <span className="detail-label">Service Request</span>
                    <span className="detail-value">
                      <Link href={srPath} className="detail-link">
                        View request <Icon name="bx-right-arrow-alt" />
                      </Link>
                    </span>
                  </div>
                )}
              </div>
            </PanelContent>
          </Panel>

          {/* Amount Breakdown */}
          <Panel variant="alt-2">
            <PanelHeader header={{ title: t("amount") }} />
            <PanelContent>
              <div className="detail-grid">
                {payment.lineItems && payment.lineItems.length > 0 ? (
                  payment.lineItems.map((item, idx) => (
                    <div key={idx} className="detail-row">
                      <span className="detail-label">{item.description}</span>
                      <span className="detail-value">
                        {formatCurrency(item.amountInCents, payment.currency)}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="detail-row">
                    <span className="detail-label">Base Amount</span>
                    <span className="detail-value">
                      {formatCurrency(payment.baseAmount, payment.currency)}
                    </span>
                  </div>
                )}
                {payment.processingFee > 0 && (
                  <div className="detail-row">
                    <span className="detail-label">Processing Fee</span>
                    <span className="detail-value">
                      {formatCurrency(payment.processingFee, payment.currency)}
                    </span>
                  </div>
                )}
                <div className="detail-row detail-row--total">
                  <span className="detail-label">Total</span>
                  <span className="detail-value detail-value--total">
                    {formatCurrency(
                      payment.baseAmount + (payment.processingFee ?? 0),
                      payment.currency
                    )}
                  </span>
                </div>
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

      {hasPropertyInfo && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Property" }} />
              <PanelContent>
                <div className="detail-grid">
                  {payment.property.name && (
                    <div className="detail-row">
                      <span className="detail-label">Name</span>
                      <span className="detail-value">
                        {payment.property.name}
                      </span>
                    </div>
                  )}
                  {payment.property.address && (
                    <div className="detail-row">
                      <span className="detail-label">Address</span>
                      <span className="detail-value">
                        {payment.property.address}
                      </span>
                    </div>
                  )}
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}
    </div>
  );
}

"use client";

import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { formatDate } from "@utils/dateFormatter";
import { vendorService } from "@services/vendors";
import { CardGrid, Card } from "@components/Cards";
import { useGetVendor } from "@users/vendors/hooks";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency } from "@utils/currencyMapper";
import { useCurrentUser } from "@hooks/useCurrentUser";
import React, { useEffect, useState, use } from "react";
import { PanelsWrapper, Panel } from "@components/Panel";
import { useNotification } from "@hooks/useNotification";
import { useSearchParams, useRouter } from "next/navigation";
import { PageHeader } from "@components/PageElements/Header";
import { useMutation, useQuery } from "@tanstack/react-query";
import { maintenanceService, RawMRListItem } from "@services/maintenance";

import { PayoutSetupModal } from "../components/PayoutSetupModal";

interface VendorPaymentsPageProps {
  params: Promise<{ uid: string }>;
}

interface InvoiceRow {
  mruid: string;
  title: string;
  propertyAddress: string;
  invoiceStatus: string;
  totalAmountInCents: number;
  submittedAt?: string;
}

const INVOICE_STATUS_BADGE: Record<string, string> = {
  paid: "success",
  approved: "primary",
  pending: "warning",
  rejected: "danger",
};

const toInvoiceRow = (r: RawMRListItem): InvoiceRow => ({
  mruid: r.mruid,
  title: r.title,
  propertyAddress:
    r.propertyId?.address?.fullAddress ?? r.propertyId?.title ?? "—",
  invoiceStatus: r.invoice?.status ?? "pending",
  totalAmountInCents: r.invoice?.totalAmountInCents ?? 0,
  submittedAt: r.invoice?.submittedAt,
});

export default function VendorPaymentsPage({
  params,
}: VendorPaymentsPageProps) {
  const { uid } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { client, user } = useAuth();
  const { refreshUser } = useCurrentUser();
  const { openNotification } = useNotification();

  const showPayoutSetup =
    user?.vendorInfo?.isPrimaryVendor === true &&
    !user?.vendorInfo?.payoutAccount?.isSetup;
  const cuid = client?.cuid ?? "";
  const vuid = user?.vendorInfo?.vuid ?? uid;

  const [showSetupModal, setShowSetupModal] = useState(false);

  const { vendor, isLoading: vendorLoading } = useGetVendor(cuid, uid);

  const { data: mrData, isLoading: mrLoading } = useQuery({
    enabled: !!cuid,
    queryKey: ["vendor-invoices", cuid],
    queryFn: () =>
      maintenanceService.listRequests(cuid, { status: "completed", limit: 50 }),
  });

  useEffect(() => {
    refreshUser();
    if (searchParams.get("payoutConfigured") === "1") {
      openNotification(
        "success",
        "Payout account ready",
        "Your account is verified and you can now receive payments."
      );
      router.replace(`/vendors/${uid}/payments`);
    }
  }, []);

  const initiateOnboardingMutation = useMutation({
    mutationFn: async () => {
      await vendorService.initiatePayoutOnboarding(cuid, vuid);
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const returnUrl = `${origin}/vendors/${uid}/payout-setup?status=return`;
      const refreshUrl = `${origin}/vendors/${uid}/payout-setup?status=refresh`;
      return vendorService.getPayoutOnboardingLink(cuid, vuid, returnUrl, refreshUrl);
    },
    onSuccess: (linkRes) => {
      if (linkRes.data?.url) {
        window.location.href = linkRes.data.url;
      } else {
        openNotification(
          "error",
          "Setup failed",
          "Failed to generate onboarding link. Please try again."
        );
      }
    },
    onError: () => {
      openNotification(
        "error",
        "Setup failed",
        "Something went wrong. Please try again."
      );
    },
  });

  if (vendorLoading) {
    return <Loading description="Loading your earnings..." size="regular" />;
  }

  const invoiceItems = (mrData?.data?.items ?? [])
    .filter((r) => !!r.invoice)
    .map(toInvoiceRow);

  const totalPaid = invoiceItems
    .filter((r) => r.invoiceStatus === "paid")
    .reduce((sum, r) => sum + r.totalAmountInCents, 0);

  const pendingPayout = invoiceItems
    .filter((r) => r.invoiceStatus === "approved")
    .reduce((sum, r) => sum + r.totalAmountInCents, 0);

  const completedJobs = vendor?.vendorInfo?.stats?.completedJobs ?? 0;

  const columns: TableColumn<InvoiceRow>[] = [
    {
      title: "Ref #",
      dataIndex: "mruid",
      render: (value: string) => <span className="sr-ref-chip">{value}</span>,
    },
    {
      title: "Job",
      dataIndex: "title",
    },
    {
      title: "Property",
      dataIndex: "propertyAddress",
    },
    {
      title: "Amount",
      dataIndex: "totalAmountInCents",
      render: (value: number) => formatCurrency(value),
    },
    {
      title: "Invoice Status",
      dataIndex: "invoiceStatus",
      render: (value: string) => (
        <span className={`badge ${INVOICE_STATUS_BADGE[value] ?? "secondary"}`}>
          {value.charAt(0).toUpperCase() + value.slice(1)}
        </span>
      ),
    },
    {
      title: "Submitted",
      dataIndex: "submittedAt",
      render: (value: string | undefined) =>
        value ? formatDate(value, { displayFormat: "numeric" }) : "—",
    },
  ];

  return (
    <div className="page vendor-portal-payments">
      <PageHeader
        title="My Earnings"
        subtitle="Your revenue and payment history"
        withBreadcrumb={false}
        headerBtn={
          showPayoutSetup ? (
            <button
              className="btn btn-sm btn-primary"
              onClick={() => setShowSetupModal(true)}
            >
              <i className="bx bx-credit-card" />
              Set up payouts
            </button>
          ) : undefined
        }
      />

      <div className="page-content">
        <CardGrid>
          <Card
            label="Total Paid"
            value={formatCurrency(totalPaid)}
            color="success"
            icon={<i className="bx bx-dollar-circle" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="Pending Payout"
            value={formatCurrency(pendingPayout)}
            color="warning"
            icon={<i className="bx bx-time-five" />}
            trend={{ value: "Awaiting payment", direction: "neutral" }}
          />
          <Card
            label="Completed Jobs"
            value={completedJobs}
            icon={<i className="bx bx-check-circle" />}
            trend={{ value: "All time", direction: "neutral" }}
          />
        </CardGrid>

        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table<InvoiceRow>
              columns={columns}
              dataSource={invoiceItems}
              loading={mrLoading}
              rowKey="mruid"
              withHeader
              headerTitle="Invoice History"
              showRowNumbers
              emptyText="No invoice records found"
              pagination={{
                pageSize: 10,
                showSizeChanger: false,
                showTotal: (total) =>
                  `${total} invoice${total !== 1 ? "s" : ""}`,
              }}
            />
          </Panel>
        </PanelsWrapper>
      </div>

      <PayoutSetupModal
        isOpen={showSetupModal}
        isInitiating={initiateOnboardingMutation.isPending}
        onClose={() => setShowSetupModal(false)}
        onSetup={initiateOnboardingMutation.mutate}
      />
    </div>
  );
}

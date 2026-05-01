import React, { useMemo } from "react";
import { Loading } from "@components/Loading";
import { Skeleton } from "@components/Skeleton";
import { Button } from "@components/FormElements";
import { formatDate } from "@utils/dateFormatter";
import { TabItem } from "@components/Tab/interface";
import { formatCurrency } from "@utils/currencyMapper";
import { TabContainer } from "@components/Tab/components";
import { PageHeader } from "@components/PageElements/Header";
import { UserProfileHeader } from "@components/UserManagement";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { DeactivateTenantModal } from "@users/tenants/components/DeactivateTenantModal";

import {
  TenantDocumentsTab,
  PaymentHistoryTab,
  TenantContactTab,
  LeaseDetailsTab,
  MaintenanceTab,
  OverviewTab,
} from "../../components/tabs";

interface TenantDetailViewProps {
  cuid: string;
  tenant: any;
  isLoading: boolean;
  isFetching: boolean;
  activeTab: string;
  showDeactivateModal: boolean;
  isAdmin: boolean;
  permission: ReturnType<typeof useUnifiedPermissions>;
  deactivateTenantMutation: { isPending: boolean };
  breadcrumbItems: Array<{ title: string; href?: string }>;
  errorBreadcrumbItems: Array<{ title: string; href?: string }>;
  onBack: () => void;
  onSendMessage: () => void;
  onViewPayments: () => void;
  onDeactivateClick: () => void;
  onConfirmDeactivate: () => void;
  onCancelDeactivate: () => void;
  onTabChange: (tabId: string) => void;
  onSendInvite: () => void;
}

export function TenantDetailView({
  tenant,
  isLoading,
  isFetching,
  activeTab,
  showDeactivateModal,
  isAdmin,
  permission,
  deactivateTenantMutation,
  breadcrumbItems,
  errorBreadcrumbItems,
  onBack,
  onSendMessage,
  onViewPayments,
  onDeactivateClick,
  onConfirmDeactivate,
  onCancelDeactivate,
  onTabChange,
  onSendInvite,
}: TenantDetailViewProps) {
  const activeLeases = tenant?.tenantInfo?.activeLeases || [];
  const hasActiveLease = activeLeases.length > 0;
  const activeLease = activeLeases[0];
  const isFormerTenant = (tenant as any)?.isFormerTenant === true;
  const isActive = tenant?.status?.toLowerCase() === "active";

  const tabItems: TabItem[] = useMemo(() => {
    if (!tenant) return [];

    const tabSkeleton = <Skeleton type="card" paragraph={{ rows: 4 }} />;

    return [
      {
        id: "overview",
        label: "Overview",
        icon: <i className="bx bx-user"></i>,
        content: isFetching ? tabSkeleton : <OverviewTab tenant={tenant} />,
      },
      {
        id: "lease",
        label: "Lease Details",
        icon: <i className="bx bx-file-blank"></i>,
        content: isFetching ? tabSkeleton : <LeaseDetailsTab tenant={tenant} />,
      },
      {
        id: "payments",
        label: "Payment History",
        icon: <i className="bx bx-dollar"></i>,
        content: isFetching ? (
          tabSkeleton
        ) : (
          <PaymentHistoryTab tenant={tenant} />
        ),
        isHidden: !permission.canViewTenantFinancials(),
      },
      {
        id: "maintenance",
        label: "Maintenance",
        icon: <i className="bx bx-wrench"></i>,
        content: isFetching ? tabSkeleton : <MaintenanceTab tenant={tenant} />,
      },
      {
        id: "contact",
        label: "Contact",
        icon: <i className="bx bx-phone"></i>,
        content: isFetching ? (
          tabSkeleton
        ) : (
          <TenantContactTab tenant={tenant} />
        ),
      },
      {
        id: "documents",
        label: "Documents",
        icon: <i className="bx bx-file"></i>,
        content: isFetching ? (
          tabSkeleton
        ) : (
          <TenantDocumentsTab tenant={tenant} />
        ),
        isHidden: !permission.canViewTenantDocuments(),
      },
    ];
  }, [tenant, permission, isFetching]);

  if (isLoading && !tenant) {
    return <Loading description="Loading tenant details..." size="regular" />;
  }

  if (!tenant) {
    return (
      <div className="page tenant-detail">
        <PageHeader
          title="Tenant Not Found"
          subtitle="Unable to load tenant details."
          withBreadcrumb={true}
          breadcrumbItems={errorBreadcrumbItems}
          headerBtn={
            <Button
              className="btn btn-default"
              label="Back"
              icon={<i className="bx bx-arrow-back"></i>}
              onClick={onBack}
            />
          }
        />
        <Skeleton type="card" paragraph={{ rows: 4 }} />
      </div>
    );
  }

  const tenantTags = [
    {
      type: "employment" as const,
      label: isFormerTenant ? "Former Tenant" : "Tenant",
      icon: isFormerTenant ? "bx bx-user-minus" : "bx bx-user-check",
    },
    ...(tenant.tenantMetrics?.currentRentStatus &&
    tenant.tenantMetrics.currentRentStatus !== "no_lease"
      ? [
          {
            type: "achievement" as const,
            label:
              tenant.tenantMetrics.currentRentStatus.charAt(0).toUpperCase() +
              tenant.tenantMetrics.currentRentStatus.slice(1).replace("_", " "),
            icon:
              tenant.tenantMetrics.currentRentStatus === "current"
                ? "bx bx-check-circle"
                : "bx bx-error-circle",
          },
        ]
      : []),
    ...(tenant.tenantInfo?.backgroundChecks &&
    tenant.tenantInfo.backgroundChecks.length > 0
      ? [
          {
            type: "achievement" as const,
            label:
              "Background Check: " +
              tenant.tenantInfo.backgroundChecks[0].status
                .charAt(0)
                .toUpperCase() +
              tenant.tenantInfo.backgroundChecks[0].status.slice(1),
            icon: "bx bx-shield-check",
          },
        ]
      : []),
  ];

  const statistics = {
    [isActive ? "Tenant Since" : "Registered"]: formatDate(tenant.joinedDate, {
      displayFormat: "full",
    }),
    "Total Rent Paid": formatCurrency(tenant.tenantMetrics?.totalRentPaid || 0),
    "On-Time Rate": `${tenant.tenantMetrics?.onTimePaymentRate || 0}%`,
    "Avg Payment Delay": `${
      tenant.tenantMetrics?.averagePaymentDelay || 0
    } days`,
    "Maintenance Requests": tenant.tenantMetrics?.totalMaintenanceRequests || 0,
    "Active Leases": activeLeases.length,
  };

  return (
    <div className="page">
      <PageHeader
        title=""
        subtitle=""
        withBreadcrumb={true}
        breadcrumbItems={breadcrumbItems}
        headerBtn={
          <div className="flex-row gap-xs">
            {isAdmin && tenant?.status?.toLowerCase() === "active" && (
              <Button
                className="btn btn-danger"
                label="Deactivate"
                icon={<i className="bx bx-user-x"></i>}
                onClick={onDeactivateClick}
                disabled={deactivateTenantMutation.isPending}
              />
            )}
            {isAdmin && tenant?.status?.toLowerCase() === "inactive" && (
              <Button
                className="btn btn-primary"
                label="Send Invite"
                icon={<i className="bx bx-user-plus"></i>}
                onClick={onSendInvite}
              />
            )}
            <Button
              className="btn btn-default"
              label="Back"
              icon={<i className="bx bx-arrow-back"></i>}
              onClick={onBack}
            />
          </div>
        }
      />

      <div className="employee-container">
        <UserProfileHeader
          user={{
            personalInfo: {
              fullName: tenant.profile.fullName,
              initials: `${tenant.profile.firstName?.[0] || ""}${
                tenant.profile.lastName?.[0] || ""
              }`,
              avatar: tenant.profile.avatar,
            },
            status: tenant.status?.toLowerCase() || "inactive",
            metaInfo: {
              primary: hasActiveLease
                ? "Active Lease"
                : isFormerTenant
                  ? "Former Tenant"
                  : "No Active Lease",
              secondary:
                hasActiveLease && activeLease?.leaseNumber
                  ? `Lease #${activeLease.leaseNumber}`
                  : hasActiveLease && activeLease?.luid
                    ? `Lease: ${activeLease.luid}`
                    : "No active lease",
              tertiary: `${tenant.status?.toLowerCase() === "active" ? "Tenant since" : "Registered"}: ${formatDate(tenant.joinedDate, { displayFormat: "full" })}`,
            },
            tags: tenantTags,
            statistics: statistics,
          }}
          primaryAction={{
            label: "Send Message",
            icon: <i className="bx bx-message"></i>,
            isVisible: isActive,
            onClick: onSendMessage,
          }}
          secondaryAction={{
            isVisible: isActive,
            label: "View Payments",
            onClick: onViewPayments,
            icon: <i className="bx bx-dollar"></i>,
          }}
        />

        <div className="employee-tabs">
          <TabContainer
            variant="profile"
            tabItems={tabItems}
            defaultTab={activeTab}
            onChange={onTabChange}
            scrollOnChange={false}
            ariaLabel="Tenant information tabs"
          />
        </div>
      </div>

      <DeactivateTenantModal
        isOpen={showDeactivateModal}
        tenantName={tenant?.profile?.fullName || ""}
        onClose={onCancelDeactivate}
        onConfirm={onConfirmDeactivate}
        isSubmitting={deactivateTenantMutation.isPending}
      />
    </div>
  );
}

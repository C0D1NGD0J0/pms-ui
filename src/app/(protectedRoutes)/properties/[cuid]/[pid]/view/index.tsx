import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { TabItem } from "@components/Tab/interface";
import { Button } from "@src/components/FormElements";
import { PageHeader } from "@components/PageElements";
import { ImageGallery } from "@components/ImageGallery";
import { TabContainer } from "@components/Tab/components";
import { SidebarLayout } from "@components/SidebarLayout";
import { ILease, IUnit } from "@interfaces/unit.interface";
import { LEASE_STATUS_BADGE_MAP } from "@utils/statusMaps";
import { useFacilityAccess } from "@hooks/useFacilityAccess";
import { PendingMediaItem } from "@store/pendingMedia.store";
import { LeaseStatusEnum } from "@interfaces/lease.interface";
import { dollarsToCents, formatCurrency } from "@utils/index";
import { AuthorizationBanner } from "@components/AuthorizationBanner";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { PropertyVerificationBanner } from "@components/PropertyVerificationBanner";
import {
  ComplianceDrawerTrigger,
  ComplianceDrawer,
} from "@components/Compliance";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  PROPERTY_EDIT_DEPARTMENTS,
  getTabDepartments,
  filterTabsByPlan,
} from "@utils/permissions";
import {
  PropertyChangesModal,
  UnitDetailsModal,
  PropertyManager,
  PropertyMetrics,
  PropertySidebar,
  AllUnitsModal,
  UnitsList,
} from "@components/Property";

import type { usePropertyDetailLogic } from "../hook";
import {
  RejectVerificationModal,
  GrantGracePeriodModal,
  PropertyFinancialsTab,
  VerifyPropertyModal,
  MaintenanceLogTab,
  PaymentHistoryTab,
  LeaseHistoryTab,
  ActiveLeasesTab,
  InspectionsTab,
  ActiveLeaseTab,
  DocumentsTab,
  FacilityTab,
} from "../components";

interface LastLeaseSummary {
  luid?: string;
  leaseNumber?: string;
  status?: LeaseStatusEnum;
  duration?: { startDate?: string; endDate?: string };
  fees?: { rentAmount?: number; currency?: string };
  tenantId?: {
    email?: string;
    profile?: {
      personalInfo?: {
        firstName?: string;
        lastName?: string;
      };
    };
  };
}

interface PropertyDetailViewProps {
  cuid: string;
  pid: string;
  data: any;
  pendingImages?: PendingMediaItem[];
  router: AppRouterInstance;
  permission: ReturnType<typeof useUnifiedPermissions>;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isChangesModalOpen: boolean;
  selectedUnit: IUnit | null;
  isUnitModalOpen: boolean;
  showAllUnits: boolean;
  setShowAllUnits: (v: boolean) => void;
  isMultiUnit: boolean;
  isUnitsLoading: boolean;
  unitsError: Error | null;
  isFetchingNextPage: boolean;
  savedUnits: IUnit[];
  singleUnitLease: ILease | null;
  lastLease: LastLeaseSummary | null;
  hasPendingChanges: boolean;
  handleViewChanges: () => void;
  closeChangesModal: () => void;
  handleModalSuccess: () => void;
  handleUnitClick: (unit: IUnit) => void;
  closeUnitModal: () => void;
  handleVerifyProperty: () => void;
  verificationModals: ReturnType<
    typeof usePropertyDetailLogic
  >["verificationModals"];
}

export function PropertyDetailView({
  cuid,
  pid,
  data,
  pendingImages,
  router,
  permission,
  isLoading,
  isFetching,
  error,
  activeTab,
  setActiveTab,
  isChangesModalOpen,
  selectedUnit,
  isUnitModalOpen,
  showAllUnits,
  setShowAllUnits,
  isMultiUnit,
  isUnitsLoading,
  unitsError,
  isFetchingNextPage,
  savedUnits,
  singleUnitLease,
  lastLease,
  hasPendingChanges,
  handleViewChanges,
  closeChangesModal,
  handleModalSuccess,
  handleUnitClick,
  closeUnitModal,
  handleVerifyProperty,
  verificationModals,
}: PropertyDetailViewProps) {
  const t = useTranslations("properties");
  const tc = useTranslations("common.actions");
  const tFacility = useTranslations("facility");
  const [isComplianceOpen, setIsComplianceOpen] = React.useState(false);

  const compliance = data?.compliance;
  const canViewCompliance =
    compliance?.isSupported &&
    (!permission.isStaff ||
      permission.inDepartment(["accounting", "operations", "management"]));

  const { hasFeature } = useEntitlements();
  const { walletOn: hasFacilityWallet } = useFacilityAccess();

  const canEditProperty =
    permission.isManagerOrAbove ||
    (permission.isStaff && permission.inDepartment(PROPERTY_EDIT_DEPARTMENTS));

  const tabItems: TabItem[] = React.useMemo(() => {
    if (!data?.property) return [];
    const hasActiveLease = isMultiUnit
      ? (data.unitInfo?.unitStats?.occupied ?? 0) > 0
      : !!singleUnitLease?.luid;

    return [
      {
        id: "tenant",
        label: t("propertyInfo"),
        icon: <Icon name="bx-info-circle" />,
        content: (
          <ActiveLeaseTab
            cuid={cuid}
            unitsInfo={{
              totalUnits: data?.unitInfo?.totalUnits ?? 0,
              occupied: data?.unitInfo?.unitStats?.occupied ?? 0,
              maxAllowedUnits: data?.unitInfo?.maxAllowedUnits ?? 0,
            }}
            property={data?.property}
            isMultiUnit={isMultiUnit}
          />
        ),
      },
      {
        id: "financials",
        label: t("financialsTab.title"),
        icon: <Icon name="bx-dollar-circle" />,
        content: <PropertyFinancialsTab property={data.property} />,
      },
      ...(hasActiveLease
        ? [
            {
              id: "tenants",
              label: isMultiUnit ? "Active Leases" : "Active Lease",
              icon: <Icon name="bx-file" />,
              content: isMultiUnit ? (
                <ActiveLeasesTab
                  units={savedUnits}
                  isLoading={isUnitsLoading}
                  cuid={cuid}
                />
              ) : (
                <ActiveLeaseTab
                  cuid={cuid}
                  unitsInfo={{
                    totalUnits: data?.unitInfo?.totalUnits ?? 0,
                    occupied: data?.unitInfo?.unitStats?.occupied ?? 0,
                    maxAllowedUnits: data?.unitInfo?.maxAllowedUnits ?? 0,
                  }}
                  property={data?.property}
                  isMultiUnit={isMultiUnit}
                  currentLease={singleUnitLease}
                />
              ),
            },
          ]
        : []),
      {
        id: "leases",
        label: "Lease History",
        icon: <Icon name="bx-history" />,
        content: (
          <LeaseHistoryTab
            cuid={cuid}
            leaseHistory={data?.leaseHistory}
            isLoading={isFetching}
          />
        ),
      },
      {
        id: "maintenance",
        label: "Service Requests",
        icon: <Icon name="bx-wrench" />,
        content: <MaintenanceLogTab cuid={cuid} pid={pid} />,
      },
      {
        id: "inspections",
        label: "Inspections",
        icon: <Icon name="bx-search-alt" />,
        content: <InspectionsTab cuid={cuid} pid={pid} />,
      },
      {
        id: "payments",
        label: "Payment History",
        icon: <Icon name="bx-credit-card" />,
        content: <PaymentHistoryTab pid={pid} />,
      },
      ...(hasFacilityWallet
        ? [
            {
              id: "facility",
              label: tFacility("title"),
              icon: <Icon name="bx-wallet" />,
              content: <FacilityTab cuid={cuid} pid={pid} />,
            },
          ]
        : []),
      {
        id: "documents",
        label: t("documents"),
        icon: <Icon name="bx-folder" />,
        content: (
          <DocumentsTab
            propertyDocuments={data.property.documents ?? []}
            editHref={
              canEditProperty
                ? `/properties/${cuid}/${pid}/edit?activeTab=documents`
                : undefined
            }
          />
        ),
      },
    ];
  }, [
    hasFeature,
    data,
    isMultiUnit,
    savedUnits,
    isUnitsLoading,
    cuid,
    pid,
    singleUnitLease,
    hasFacilityWallet,
    tFacility,
    canEditProperty,
  ]);

  const planTabs = filterTabsByPlan(tabItems, hasFeature);
  const visibleTabs = permission.isStaff
    ? planTabs.filter((tab) => {
        const depts = getTabDepartments(tab.id);
        return depts === null || permission.inDepartment(depts);
      })
    : planTabs;

  const effectiveTab = visibleTabs.some((t) => t.id === activeTab)
    ? activeTab
    : (visibleTabs[0]?.id ?? activeTab);

  if (isLoading) {
    return <Loading description={t("propertyDetails")} />;
  }

  if (error || !data?.property) {
    return (
      <div className="page property-show">
        <div className="error-message">
          <h2>Error Loading Property</h2>
          <p>Unable to load property data. Please try again.</p>
        </div>
      </div>
    );
  }

  const isOccupied = data.property.occupancyStatus === "occupied";
  const leaseHref =
    !isMultiUnit && isOccupied && singleUnitLease?.luid
      ? `/leases/${cuid}/${singleUnitLease.luid}`
      : null;

  return (
    <div className="page property-show">
      <AuthorizationBanner
        authorizationStatus={data?.authorizationStatus}
        editUrl={`/properties/${cuid}/${pid}/edit`}
      />
      <PropertyVerificationBanner
        verificationStatus={data?.property?.verificationStatus}
        gracePeriodExpiresAt={
          data?.property?.verificationGracePeriod?.expiresAt
        }
        rejectionReason={
          data?.property?.verificationDetails?.at(-1)?.rejectionReason
        }
        onVerify={handleVerifyProperty}
        onReject={verificationModals.openReject}
        onGrantGracePeriod={verificationModals.openGracePeriod}
      />
      <VerifyPropertyModal
        isOpen={verificationModals.isVerifyOpen}
        propertyName={data?.property?.name}
        isSubmitting={verificationModals.isVerifying}
        onClose={verificationModals.closeVerify}
        onConfirm={verificationModals.submitVerify}
      />
      <RejectVerificationModal
        isOpen={verificationModals.isRejectOpen}
        propertyName={data?.property?.name}
        isSubmitting={verificationModals.isRejecting}
        onClose={verificationModals.closeReject}
        onConfirm={verificationModals.submitReject}
      />
      <GrantGracePeriodModal
        isOpen={verificationModals.isGracePeriodOpen}
        propertyName={data?.property?.name}
        isSubmitting={verificationModals.isGranting}
        onClose={verificationModals.closeGracePeriod}
        onConfirm={verificationModals.submitGracePeriod}
      />
      <PageHeader
        title={data?.property?.name}
        subtitle={`Property ID: #${data?.property?.pid} | ${
          data?.property?.address?.fullAddress || "No address"
        }`}
        headerBtn={
          <div className="flex-row">
            <Button
              label={tc("back")}
              className="btn-md btn-outline"
              icon={<Icon name="bx-arrow-back" />}
              onClick={() => {
                router.back();
              }}
            />
            {canViewCompliance && (
              <ComplianceDrawerTrigger
                onClick={() => setIsComplianceOpen(true)}
                buttonClassName="btn-md btn-outline"
              />
            )}
            {permission.isManagerOrAbove ||
            (permission.isStaff &&
              permission.inDepartment(PROPERTY_EDIT_DEPARTMENTS)) ? (
              <Link
                href={{
                  pathname: `/properties/${data?.property?.cuid}/${data?.property?.pid}/edit`,
                  query: { activeTab: "basic" },
                }}
                className="btn btn-outline"
              >
                <Icon name="bx-edit" className="btn-icon" />
                <strong>{t("editProperty")}</strong>
              </Link>
            ) : hasPendingChanges ? (
              <Button
                label="Pending Review..."
                disabled
                className="btn-md btn-outline-danger"
                icon={<Icon name="bx-edit" />}
              />
            ) : null}
            {data?.unitInfo?.canAddUnit &&
              (permission.isManagerOrAbove ||
                (permission.isStaff &&
                  permission.inDepartment(PROPERTY_EDIT_DEPARTMENTS))) && (
                <Link
                  href={{
                    pathname: `/properties/${data?.property?.cuid}/${data?.property?.pid}/edit`,
                    query: { activeTab: "units" },
                  }}
                  className="btn btn-primary"
                >
                  <Icon name="bx-edit" className="btn-plus" />
                  <strong>{t("units.addUnit")}</strong>
                </Link>
              )}
          </div>
        }
      />

      {data?.property?.pendingChangesPreview && (
        <div className="alert-info">
          <p>
            Property has pending changes from{" "}
            {data.property?.pendingChanges?.displayName || "Unknown User"}
          </p>
          <Button
            label="View Changes"
            className="btn-sm"
            onClick={handleViewChanges}
          />
        </div>
      )}

      <SidebarLayout
        sidebar={
          <PropertySidebar>
            {/* Previous lease summary for vacant properties */}
            {!isOccupied &&
              lastLease &&
              (!permission.isStaff ||
                permission.inDepartment([
                  "accounting",
                  "operations",
                  "management",
                ])) &&
              (() => {
                if (!lastLease.luid) return null;
                const lease = lastLease;

                const tenantFirst =
                  lease.tenantId?.profile?.personalInfo?.firstName || "";
                const tenantLast =
                  lease.tenantId?.profile?.personalInfo?.lastName || "";
                const tenantName =
                  `${tenantFirst} ${tenantLast}`.trim() ||
                  lease.tenantId?.email ||
                  "—";
                const leaseDetailHref = `/leases/${cuid}/${lease.luid}`;
                const badge = LEASE_STATUS_BADGE_MAP[
                  lease.status as LeaseStatusEnum
                ] ?? {
                  status: "inactive" as const,
                  label: lease.status || "Unknown",
                };

                return (
                  <div className="sidebar-section">
                    <h4>Previous Lease</h4>
                    <div className="sidebar-lease-card">
                      <div className="sidebar-lease-row">
                        <span className="sidebar-lease-label">Last Tenant</span>
                        <span className="sidebar-lease-value">
                          {tenantName}
                        </span>
                      </div>
                      <div className="sidebar-lease-row">
                        <span className="sidebar-lease-label">Lease #</span>
                        <Link
                          href={leaseDetailHref}
                          className="sidebar-lease-value link-primary"
                        >
                          {lease.leaseNumber || lease.luid}
                        </Link>
                      </div>
                      <div className="sidebar-lease-row">
                        <span className="sidebar-lease-label">Status</span>
                        <StatusBadge status={badge.status}>
                          {badge.label}
                        </StatusBadge>
                      </div>
                      {lease.duration?.startDate && lease.duration?.endDate && (
                        <div className="sidebar-lease-row">
                          <span className="sidebar-lease-label">Period</span>
                          <span className="sidebar-lease-value">
                            {formatDate(lease.duration.startDate, {
                              displayFormat: "shortMonth",
                            })}{" "}
                            —{" "}
                            {formatDate(lease.duration.endDate, {
                              displayFormat: "shortMonth",
                            })}
                          </span>
                        </div>
                      )}
                      {lease.fees?.rentAmount && lease.fees.rentAmount > 0 && (
                        <div className="sidebar-lease-row">
                          <span className="sidebar-lease-label">Rent</span>
                          <span className="sidebar-lease-value">
                            {formatCurrency(
                              lease.fees.rentAmount,
                              lease.fees.currency ?? "USD"
                            )}
                            /mo
                          </span>
                        </div>
                      )}
                      <Link
                        href={leaseDetailHref}
                        className="btn btn-sm btn-outline sidebar-lease-btn"
                      >
                        <Icon name="bx-file" />
                        View Lease Details
                      </Link>
                    </div>
                  </div>
                );
              })()}

            <ImageGallery
              images={data.property.images}
              pendingMedia={pendingImages}
              title="Property Gallery"
            />
            {(data.unitInfo?.currentUnits ?? 0) > 0 && isMultiUnit && (
              <UnitsList
                units={savedUnits}
                errors={unitsError}
                isLoading={isUnitsLoading}
                unitsStats={data?.unitInfo}
                onUnitClick={handleUnitClick}
                onViewAll={() => setShowAllUnits(true)}
                hideFinancials={
                  permission.isStaff &&
                  permission.inDepartment(["security", "maintenance"])
                }
              />
            )}
            {data.property.manager && (
              <PropertyManager
                manager={{
                  name: data.property.manager.fullName,
                  title: t("managers"),
                  avatar: data.property.manager.fullName
                    .split(" ")
                    .map((n: string) => n[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2),
                  contact: {
                    phone: data.property.manager.phoneNumber || "N/A",
                    email: data.property.manager.email,
                  },
                  stats: [],
                }}
              />
            )}

            {data.property.assignedStaff?.length > 0 && (
              <div className="sidebar-section">
                <h4>Assigned Staff ({data.property.assignedStaff.length})</h4>
                <div className="sidebar-staff-list">
                  {data.property.assignedStaff.map((staff: any) => (
                    <div
                      key={staff.uid || staff.email}
                      className="sidebar-staff-item"
                    >
                      <Link
                        href={`/users/${cuid}/user-edit/${staff.uid}`}
                        className="link-primary"
                      >
                        {staff.fullName || staff.email}
                      </Link>
                      {staff.department && (
                        <span className="badge neutral">
                          {staff.department}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Active lease summary — hidden from security and maintenance */}
            {!isMultiUnit &&
              leaseHref &&
              (!permission.isStaff ||
                permission.inDepartment([
                  "accounting",
                  "operations",
                  "management",
                ])) && (
                <div className="sidebar-section">
                  <h4>Active Lease</h4>
                  {leaseHref ? (
                    <div className="sidebar-lease-card">
                      <div className="sidebar-lease-row">
                        <span className="sidebar-lease-label">Lease ID</span>
                        <Link
                          href={leaseHref}
                          className="sidebar-lease-value link-primary"
                        >
                          {singleUnitLease!.luid}
                        </Link>
                      </div>
                      <div className="sidebar-lease-row">
                        <span className="sidebar-lease-label">Status</span>
                        <span className="badge success">Active</span>
                      </div>
                      {data.property.fees?.rentAmount &&
                        parseFloat(data.property.fees.rentAmount) > 0 && (
                          <div className="sidebar-lease-row">
                            <span className="sidebar-lease-label">Rent</span>
                            <span className="sidebar-lease-value">
                              {formatCurrency(
                                dollarsToCents(data.property.fees.rentAmount),
                                data.property.fees.currency ?? "USD"
                              )}
                              /mo
                            </span>
                          </div>
                        )}
                      <Link
                        href={leaseHref}
                        className="btn btn-sm btn-outline sidebar-lease-btn"
                      >
                        <Icon name="bx-file" />
                        View Lease Details
                      </Link>
                    </div>
                  ) : (
                    <p className="sidebar-muted">Lease details unavailable</p>
                  )}
                </div>
              )}
          </PropertySidebar>
        }
      >
        {data.metrics &&
          (!permission.isStaff ||
            permission.inDepartment([
              "accounting",
              "operations",
              "management",
            ])) && (
            <PropertyMetrics
              metrics={[
                {
                  value: formatCurrency(
                    data.metrics.rentAmount,
                    data.property?.fees?.currency || "USD"
                  ),
                  label: "Monthly Rent",
                  tooltip:
                    "Total rent collected from all active leases, including any pet fees.",
                },
                {
                  value: formatCurrency(
                    data.metrics.annualRevenue,
                    data.property?.fees?.currency || "USD"
                  ),
                  label: "Annual Revenue",
                  tooltip:
                    "Monthly rent × 12. Reflects gross income before management fees.",
                },
                {
                  value: `${data.metrics.occupancyRate}%`,
                  label: "Occupancy Rate",
                  tooltip:
                    "Percentage of units currently occupied (active leases ÷ total units).",
                },
                {
                  value: formatCurrency(
                    data.metrics.monthlyNetIncome,
                    data.property?.fees?.currency || "USD"
                  ),
                  label: "Monthly Net Income",
                  tooltip:
                    "Monthly rent minus the management fee set on this property.",
                },
              ]}
            />
          )}

        <TabContainer
          variant="profile"
          tabItems={visibleTabs}
          defaultTab={effectiveTab}
          onChange={setActiveTab}
          scrollOnChange={false}
          ariaLabel="Property management tabs"
        />
        <PanelsWrapper>
          <Panel>
            <PanelHeader header={{ title: "Property Notes" }} />
            <PanelContent>
              <div className="detail-empty-state">
                <Icon name="bx-note" />
                <p>No property notes yet.</p>
                <p>
                  Add notes to document incidents, observations, maintenance
                  events, or tenant interactions for this property.
                </p>
              </div>
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </SidebarLayout>

      {(data?.property as any)?.pendingChangesPreview && (
        <PropertyChangesModal
          visible={isChangesModalOpen}
          property={data.property}
          permission={permission}
          pendingChanges={(data.property as any).pendingChangesPreview}
          requesterName={
            (data.property as any).pendingChangesPreview?.displayName ||
            "Unknown User"
          }
          onSuccess={handleModalSuccess}
          onCancel={closeChangesModal}
        />
      )}

      <UnitDetailsModal
        unit={selectedUnit}
        visible={isUnitModalOpen}
        onClose={closeUnitModal}
        pid={pid}
      />

      <AllUnitsModal
        isOpen={showAllUnits}
        onClose={() => setShowAllUnits(false)}
        units={savedUnits}
        isLoading={isUnitsLoading || isFetchingNextPage}
        unitsStats={data?.unitInfo}
        onUnitClick={handleUnitClick}
        hideFinancials={
          permission.isStaff &&
          permission.inDepartment(["security", "maintenance"])
        }
      />

      {canViewCompliance && compliance && (
        <ComplianceDrawer
          isOpen={isComplianceOpen}
          onClose={() => setIsComplianceOpen(false)}
          data={{
            jurisdictionName: compliance.jurisdiction?.name,
            legislation: compliance.jurisdiction?.legislation,
            guidelineYear: compliance.rentGuideline?.year,
            guidelinePercentage: compliance.rentGuideline?.guidelinePercentage,
            noticePeriodDays: compliance.rentIncreaseRules?.noticePeriodDays,
            noticeForm: compliance.rentIncreaseRules?.noticeForm,
            exemptionNote: compliance.rentIncreaseRules?.exemptionNote,
            forms: compliance.forms,
          }}
        />
      )}
    </div>
  );
}

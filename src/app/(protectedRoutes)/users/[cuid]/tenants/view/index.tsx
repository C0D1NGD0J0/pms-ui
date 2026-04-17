import React from "react";
import { Loading } from "@src/components/Loading";
import { CardGrid, Card } from "@components/Cards";
import { ChartContainer } from "@components/Charts";
import { PageHeader } from "@components/PageElements/Header";
import { DeactivateUserModal } from "@components/UserManagement";
import { FilteredUserTableData } from "@interfaces/user.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { TenantTableView } from "../components/TenantTableView";

interface TenantsViewProps {
  tenants: FilteredUserTableData[];
  sortOptions: any;
  pagination: any;
  totalCount: number;
  isLoading: boolean;
  tenantStats: any;
  tenantStatusDistribution: Array<{
    name: string;
    value: number;
    percentage: number;
  }>;
  leaseDurationDistribution: Array<{ name: string; value: number }>;
  legendColors: string[];
  permission: ReturnType<typeof useUnifiedPermissions>;
  showDeactivateModal: boolean;
  modalErrorMessage: string;
  selectedTenant: { uid: string; name: string } | null;
  deactivateTenantMutation: { isPending: boolean };
  onEditTenant: (tenant: FilteredUserTableData) => void;
  onViewTenantDetails: (tenant: FilteredUserTableData) => void;
  onDeactivateTenant: (tenant: FilteredUserTableData) => void;
  onConfirmDeactivate: () => void;
  onCancelDeactivate: () => void;
  onViewLeases: () => void;
  onSortDirectionChange: () => void;
  onPageChange: (page: number) => void;
  onSortByChange: (sortBy: string) => void;
  onSearch: (query: string) => void;
}

export function TenantsView({
  tenants,
  sortOptions,
  pagination,
  totalCount,
  isLoading,
  tenantStats,
  tenantStatusDistribution,
  leaseDurationDistribution,
  legendColors,
  permission,
  showDeactivateModal,
  modalErrorMessage,
  selectedTenant,
  deactivateTenantMutation,
  onEditTenant,
  onViewTenantDetails,
  onDeactivateTenant,
  onConfirmDeactivate,
  onCancelDeactivate,
  onViewLeases,
  onSortDirectionChange,
  onPageChange,
  onSortByChange,
  onSearch,
}: TenantsViewProps) {
  return (
    <div className="page-container">
      <div className="page add-users-page">
        <PageHeader title="Tenant Management" />

        <CardGrid>
          <Card
            label="Total Tenants"
            value={tenantStats?.total ?? 0}
            icon={<i className="bx bx-user-check"></i>}
          />
          <Card
            label="Active Leases"
            value={tenantStats?.activeLeases ?? 0}
            icon={<i className="bx bx-file-contract"></i>}
            color="success"
            trend={{
              value: String(tenantStats?.expiredLeases ?? 0),
              direction: "down",
              period: "expired",
            }}
          />
          <Card
            label="Occupancy Rate"
            value={`${tenantStats?.occupancyRate ?? 0}%`}
            icon={<i className="bx bx-home-check"></i>}
            color="revenue"
          />
          <Card
            label="Avg. Monthly Rent"
            value={`$${(tenantStats?.averageRent ?? 0).toLocaleString()}`}
            icon={<i className="bx bx-dollar-circle"></i>}
            color="revenue"
          />
        </CardGrid>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <TenantTableView
                tenants={tenants}
                filterOptions={sortOptions}
                handlePageChange={onPageChange}
                handleSortByChange={onSortByChange}
                handleSortDirectionChange={onSortDirectionChange}
                handleSearch={onSearch}
                isLoading={isLoading}
                onEdit={onEditTenant}
                onDeactivate={onDeactivateTenant}
                onViewDetails={onViewTenantDetails}
                pagination={pagination}
                totalCount={totalCount}
                permissions={permission}
              />
            </Panel>
          </PanelsWrapper>
        </div>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Tenant Status Distribution" }} />
              <PanelContent>
                {isLoading ? (
                  <Loading description="Loading stats..." />
                ) : (
                  <div className="analytics-cards">
                    <div className="analytics-card">
                      <ChartContainer
                        type="donut"
                        data={tenantStatusDistribution}
                        height={300}
                        colors={legendColors}
                        chartProps={{
                          donutchart: { showTotal: true, showTooltip: true },
                        }}
                        showLegend={true}
                        legend={tenantStatusDistribution.map(
                          (status, index) => ({
                            name: status.name,
                            color: legendColors[index],
                            percentage: status.percentage,
                          })
                        )}
                        emptyStateMessage="No tenant data available"
                        emptyStateIcon={<i className="bx bx-user"></i>}
                      />
                    </div>
                  </div>
                )}
              </PanelContent>
            </Panel>

            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Lease Duration Distribution" }} />
              <PanelContent>
                {isLoading ? (
                  <Loading description="Loading stats..." />
                ) : (
                  <div className="analytics-cards">
                    <div className="analytics-card">
                      <ChartContainer
                        type="verticalBar"
                        data={leaseDurationDistribution}
                        height={300}
                        chartProps={{
                          barChart: {
                            valueKey: "value",
                            nameKey: "name",
                            showAxis: true,
                            showGrid: true,
                          },
                        }}
                        emptyStateMessage="No lease duration data available"
                        emptyStateIcon={<i className="bx bx-calendar"></i>}
                      />
                    </div>
                  </div>
                )}
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      </div>

      <DeactivateUserModal
        isOpen={showDeactivateModal}
        userName={selectedTenant?.name || ""}
        userType="tenant"
        onClose={onCancelDeactivate}
        onConfirm={onConfirmDeactivate}
        isSubmitting={deactivateTenantMutation.isPending}
        errorMessage={modalErrorMessage}
        errorAction={
          modalErrorMessage
            ? {
                label: "View Leases",
                onClick: onViewLeases,
              }
            : undefined
        }
      />
    </div>
  );
}

import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { ChartContainer } from "@components/Charts";
import { PageHeader } from "@components/PageElements";
import { StatsDistribution } from "@interfaces/common.interface";
import { FilteredUserTableData } from "@interfaces/user.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { IInvitationFormData } from "@interfaces/invitation.interface";
import { DeactivateUserModal, AddUserModal } from "@components/UserManagement";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { VendorTableView } from "../components/VendorTableView";

interface VendorsViewProps {
  vendors: FilteredUserTableData[];
  serviceOptions: any;
  pagination: any;
  totalCount: number;
  isLoading: boolean;
  stats: any;
  businessTypeData: StatsDistribution[];
  servicesData: StatsDistribution[];
  businessTypeLegendColors: string[];
  servicesLegendColors: string[];
  permission: ReturnType<typeof useUnifiedPermissions>;
  isAddVendorModalOpen: boolean;
  isSubmittingInvite: boolean;
  showDeactivateModal: boolean;
  vendorWarnings: string[];
  selectedVendor: {
    uid: string;
    name: string;
    isPrimaryVendor: boolean;
  } | null;
  removeVendorMutation: { isPending: boolean };
  onEditVendor: (vendor: FilteredUserTableData) => void;
  onViewVendorDetails: (vendor: FilteredUserTableData) => void;
  onDeactivateVendor: (vendor: FilteredUserTableData) => void;
  onReconnectVendor: (vendor: FilteredUserTableData) => void;
  onConfirmDeactivate: () => void;
  onCancelDeactivate: () => void;
  onAddNewVendor: () => void;
  onCloseModal: () => void;
  onSubmitVendorInvite: (data: Partial<IInvitationFormData>) => void;
  onSortDirectionChange: () => void;
  onPageChange: (page: number) => void;
  onServiceTypeFilter: (serviceType: string) => void;
  onSearch: (query: string) => void;
}

export function VendorsView({
  vendors,
  serviceOptions,
  pagination,
  totalCount,
  isLoading,
  stats,
  businessTypeData,
  servicesData,
  businessTypeLegendColors,
  servicesLegendColors,
  permission,
  isAddVendorModalOpen,
  isSubmittingInvite,
  showDeactivateModal,
  vendorWarnings,
  selectedVendor,
  removeVendorMutation,
  onEditVendor,
  onViewVendorDetails,
  onDeactivateVendor,
  onReconnectVendor,
  onConfirmDeactivate,
  onCancelDeactivate,
  onAddNewVendor,
  onCloseModal,
  onSubmitVendorInvite,
  onSortDirectionChange,
  onPageChange,
  onServiceTypeFilter,
  onSearch,
}: VendorsViewProps) {
  const headerButtons = (
    <div className="flex-row">
      <Button
        label="Add new vendor"
        className="btn btn-success"
        onClick={onAddNewVendor}
        icon={<Icon name="bx-plus-circle" />}
      />
    </div>
  );

  const vendorEmptyState = (
    <EmptyState
      icon={{ name: "bx-hard-hat", variant: "boxicon" }}
      title="No Vendors"
      description="Add your first vendor to manage service providers."
      action={
        <Button
          label="Add new vendor"
          className="btn btn-primary btn-sm"
          onClick={onAddNewVendor}
          icon={<Icon name="bx-plus-circle" />}
        />
      }
    />
  );

  return (
    <div className="page-container">
      <div className="page vendor-management-page">
        <PageHeader title="Vendor Management" headerBtn={headerButtons} />

        <CardGrid>
          <Card
            label="Total Vendors"
            value={stats?.totalVendors || totalCount}
            icon={<Icon name="bx-building" />}
          />
          <Card
            label="Business Types"
            value={businessTypeData.length}
            icon={<Icon name="bx-category" />}
            trend={
              businessTypeData.length > 0
                ? {
                    value: businessTypeData[0]?.name,
                    direction: "neutral",
                    period: "most common",
                  }
                : undefined
            }
          />
          <Card
            label="Services Offered"
            value={servicesData.length}
            icon={<Icon name="bx-wrench" />}
            trend={
              servicesData.length > 0
                ? {
                    value: servicesData[0]?.name,
                    direction: "neutral",
                    period: "most popular",
                  }
                : undefined
            }
          />
          <Card
            label="Active Vendors"
            value={stats?.activeVendors ?? 0}
            icon={<Icon name="bx-check-circle" />}
            color="success"
            trend={
              stats && stats.totalVendors > 0
                ? {
                    value: `${Math.round((stats.activeVendors / stats.totalVendors) * 100)}%`,
                    direction: "neutral",
                    period: "of total",
                  }
                : undefined
            }
          />
        </CardGrid>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <VendorTableView
                vendors={vendors}
                filterOptions={serviceOptions}
                handlePageChange={onPageChange}
                handleSortByChange={onServiceTypeFilter}
                handleSortDirectionChange={onSortDirectionChange}
                handleSearch={onSearch}
                isLoading={isLoading}
                onEdit={onEditVendor}
                onDeactivate={onDeactivateVendor}
                onReconnect={onReconnectVendor}
                onViewDetails={onViewVendorDetails}
                pagination={pagination}
                totalCount={totalCount}
                permissions={permission}
                emptyText={vendorEmptyState}
              />
            </Panel>
          </PanelsWrapper>
        </div>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Vendor Business Types" }} />
              <PanelContent>
                <div className="analytics-cards">
                  <div className="analytics-card">
                    <ChartContainer
                      type="donut"
                      data={businessTypeData}
                      height={300}
                      colors={businessTypeLegendColors}
                      chartProps={{
                        donutchart: { showTotal: true, showTooltip: true },
                      }}
                      showLegend={true}
                      legend={businessTypeData.map((type, index) => ({
                        name: type.name,
                        color: businessTypeLegendColors[index],
                        percentage: type.percentage,
                      }))}
                      emptyStateMessage="No business type data available"
                      emptyStateIcon={<Icon name="bx-category" />}
                    />
                  </div>
                </div>
              </PanelContent>
            </Panel>

            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Services Offered" }} />
              <PanelContent>
                <div className="analytics-cards">
                  <div className="analytics-card">
                    <ChartContainer
                      type="donut"
                      data={servicesData}
                      height={300}
                      colors={servicesLegendColors}
                      chartProps={{
                        donutchart: { showTotal: true, showTooltip: true },
                      }}
                      showLegend={true}
                      legend={servicesData.map((service, index) => ({
                        name: service.name,
                        color: servicesLegendColors[index],
                        percentage: service.percentage,
                      }))}
                      emptyStateMessage="No services data available"
                      emptyStateIcon={<Icon name="bx-wrench" />}
                    />
                  </div>
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      </div>

      <AddUserModal
        userType="vendor"
        isOpen={isAddVendorModalOpen}
        onClose={onCloseModal}
        onSubmit={onSubmitVendorInvite}
        isSubmitting={isSubmittingInvite}
      />

      <DeactivateUserModal
        isOpen={showDeactivateModal}
        userName={selectedVendor?.name || ""}
        userType="vendor"
        onClose={onCancelDeactivate}
        onConfirm={onConfirmDeactivate}
        isSubmitting={removeVendorMutation.isPending}
        warnings={vendorWarnings.length > 0 ? vendorWarnings : undefined}
      />
    </div>
  );
}

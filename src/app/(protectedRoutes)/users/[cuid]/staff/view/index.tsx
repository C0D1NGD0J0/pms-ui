import React from "react";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { ChartContainer } from "@components/Charts";
import { PageHeader } from "@components/PageElements/Header";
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

import { EmployeeTableView } from "../components/EmployeeTableView";

interface StaffViewProps {
  cuid: string;
  employees: FilteredUserTableData[];
  sortOptions: ReturnType<typeof useUnifiedPermissions> extends never
    ? never
    : any;
  pagination: any;
  totalCount: number;
  isLoading: boolean;
  statsLoading: boolean;
  stats: any;
  departmentStats: Array<{ name: string; value: number; percentage?: number }>;
  legendColors: string[];
  roleDistribution: Array<{ name: string; value: number }>;
  staffCount: number;
  managerCount: number;
  permission: ReturnType<typeof useUnifiedPermissions>;
  isAddEmployeeModalOpen: boolean;
  isSubmittingInvite: boolean;
  showDeactivateModal: boolean;
  selectedEmployee: { uid: string; name: string } | null;
  removeEmployeeMutation: { isPending: boolean };
  onEditEmployee: (employee: FilteredUserTableData) => void;
  onViewEmployeeDetails: (employee: FilteredUserTableData) => void;
  onDeactivateEmployee: (employee: FilteredUserTableData) => void;
  onReconnectEmployee: (employee: FilteredUserTableData) => void;
  onConfirmDeactivate: () => void;
  onCancelDeactivate: () => void;
  onAddNewEmployee: () => void;
  onCloseModal: () => void;
  onSubmitEmployeeInvite: (data: Partial<IInvitationFormData>) => void;
  onSortDirectionChange: () => void;
  onPageChange: (page: number) => void;
  onSortByChange: (sortBy: string) => void;
  onSearch: (query: string) => void;
}

export function StaffView({
  employees,
  sortOptions,
  pagination,
  totalCount,
  isLoading,
  statsLoading,
  stats,
  departmentStats,
  legendColors,
  roleDistribution,
  staffCount,
  managerCount,
  permission,
  isAddEmployeeModalOpen,
  isSubmittingInvite,
  showDeactivateModal,
  selectedEmployee,
  removeEmployeeMutation,
  onEditEmployee,
  onViewEmployeeDetails,
  onDeactivateEmployee,
  onReconnectEmployee,
  onConfirmDeactivate,
  onCancelDeactivate,
  onAddNewEmployee,
  onCloseModal,
  onSubmitEmployeeInvite,
  onSortDirectionChange,
  onPageChange,
  onSortByChange,
  onSearch,
}: StaffViewProps) {
  const headerButtons = (
    <div className="flex-row">
      <Button
        label="Add new employee"
        className="btn btn-success"
        onClick={onAddNewEmployee}
        icon={<i className="bx bx-plus-circle"></i>}
      />
    </div>
  );

  return (
    <div className="page-container">
      <div className="page add-users-page">
        <PageHeader title="Employee Management" headerBtn={headerButtons} />

        <CardGrid>
          <Card
            label="Total Employees"
            value={stats?.totalFilteredUsers ?? 0}
            icon={<i className="bx bx-group"></i>}
          />
          <Card
            label="Departments"
            value={departmentStats.length}
            icon={<i className="bx bx-buildings"></i>}
            description={`Most common: ${departmentStats[0]?.name ?? "N/A"}`}
          />
          <Card
            label="Staff"
            value={staffCount}
            icon={<i className="bx bx-id-card"></i>}
            color="success"
            description="staff members"
          />
          <Card
            label="Managers"
            value={managerCount}
            icon={<i className="bx bx-user-badge"></i>}
            color="revenue"
            description="managers"
          />
        </CardGrid>

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <EmployeeTableView
                employees={employees}
                filterOptions={sortOptions}
                handlePageChange={onPageChange}
                handleSortByChange={onSortByChange}
                handleSortDirectionChange={onSortDirectionChange}
                handleSearch={onSearch}
                isLoading={isLoading}
                onEdit={onEditEmployee}
                onDeactivate={onDeactivateEmployee}
                onReconnect={onReconnectEmployee}
                onViewDetails={onViewEmployeeDetails}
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
              <PanelHeader
                header={{ title: "Employee Department Distribution" }}
              />
              <PanelContent>
                {statsLoading ? (
                  <Loading description="Loading stats..." />
                ) : (
                  <div className="analytics-cards">
                    <div className="analytics-card">
                      <ChartContainer
                        type="donut"
                        data={departmentStats}
                        height={300}
                        colors={legendColors}
                        chartProps={{
                          donutchart: { showTotal: true, showTooltip: true },
                        }}
                        showLegend={true}
                        legend={departmentStats.map((dept, index) => ({
                          name: dept.name,
                          color: legendColors[index],
                          percentage: dept.percentage,
                        }))}
                        emptyStateMessage="No department data available"
                        emptyStateIcon={<i className="bx bx-building"></i>}
                      />
                    </div>
                  </div>
                )}
              </PanelContent>
            </Panel>

            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Employee Role Distribution" }} />
              <PanelContent>
                {statsLoading ? (
                  <Loading description="Loading stats..." />
                ) : (
                  <div className="analytics-cards">
                    <div className="analytics-card">
                      <ChartContainer
                        type="verticalBar"
                        data={roleDistribution}
                        height={300}
                        chartProps={{
                          barChart: {
                            valueKey: "value",
                            nameKey: "name",
                            showAxis: true,
                            showGrid: true,
                          },
                        }}
                        emptyStateMessage="No role data available"
                        emptyStateIcon={<i className="bx bx-user-voice"></i>}
                      />
                    </div>
                  </div>
                )}
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      </div>

      <AddUserModal
        userType="employee"
        isOpen={isAddEmployeeModalOpen}
        onClose={onCloseModal}
        onSubmit={onSubmitEmployeeInvite}
        isSubmitting={isSubmittingInvite}
      />

      <DeactivateUserModal
        isOpen={showDeactivateModal}
        userName={selectedEmployee?.name || ""}
        userType="employee"
        onClose={onCancelDeactivate}
        onConfirm={onConfirmDeactivate}
        isSubmitting={removeEmployeeMutation.isPending}
      />
    </div>
  );
}

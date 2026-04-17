import React, { useMemo } from "react";
import { Loading } from "@components/Loading";
import { Skeleton } from "@components/Skeleton";
import { Button } from "@components/FormElements";
import { TabItem } from "@components/Tab/interface";
import { TabContainer } from "@components/Tab/components";
import { PageHeader } from "@components/PageElements/Header";
import { UserProfileHeader } from "@components/UserManagement";
import { EmployeeDetailResponse } from "@interfaces/user.interface";
import {
  PerformanceTab,
  MaintenanceTab,
  PropertiesTab,
  DocumentsTab,
  ContactTab,
  TasksTab,
} from "@components/UserDetail";

import { OverviewTab } from "../../components/tabs";

interface StaffDetailViewProps {
  cuid: string;
  uid: string;
  employee: EmployeeDetailResponse | null | undefined;
  isLoading: boolean;
  error: Error | null;
  activeTab: string;
  isResourceOwner: boolean;
  maintenanceItems: any[];
  maintenanceLoading: boolean;
  breadcrumbItems: Array<{ title: string; href?: string }>;
  errorBreadcrumbItems: Array<{ title: string; href?: string }>;
  onBack: () => void;
  onSendMessage: () => void;
  onViewSchedule: () => void;
  onTabChange: (tabId: string) => void;
}

export function StaffDetailView({
  cuid,
  employee,
  isLoading,
  error,
  activeTab,
  isResourceOwner,
  maintenanceItems,
  maintenanceLoading,
  breadcrumbItems,
  errorBreadcrumbItems,
  onBack,
  onSendMessage,
  onViewSchedule,
  onTabChange,
}: StaffDetailViewProps) {
  const tabItems: TabItem[] = useMemo(() => {
    if (!employee) return [];
    return [
      {
        id: "overview",
        label: "Overview",
        icon: <i className="bx bx-user"></i>,
        content: <OverviewTab employee={employee} />,
      },
      {
        id: "contact",
        label: "Contact",
        icon: <i className="bx bx-phone"></i>,
        content: (
          <ContactTab
            userType="employee"
            contactInfo={{
              primary: {
                name: employee.profile.fullName,
                phone: employee.profile.phoneNumber,
                email: employee.profile.email,
              },
              office: {
                address: employee.employeeInfo.officeInfo.address,
                city: employee.employeeInfo.officeInfo.city,
                hours: employee.employeeInfo.officeInfo.workHours,
              },
              emergency: {
                name: employee.employeeInfo.emergencyContact.name,
                phone: employee.employeeInfo.emergencyContact.phone,
                relationship:
                  employee.employeeInfo.emergencyContact.relationship,
              },
              manager: {
                name: employee.employeeInfo.directManager,
                title: "Direct Manager",
                phone: "",
                email: "",
              },
            }}
          />
        ),
        isHidden: !isResourceOwner,
      },
      {
        id: "performance",
        label: "Performance",
        icon: <i className="bx bx-trending-up"></i>,
        content: (
          <PerformanceTab
            userType="employee"
            metrics={{
              taskCompletionRate:
                employee.employeeInfo.performance.taskCompletionRate,
              satisfaction:
                employee.employeeInfo.performance.tenantSatisfaction,
              occupancyRate:
                employee.employeeInfo.performance.avgOccupancyRate,
              responseTime: employee.employeeInfo.performance.avgResponseTime,
            }}
            monthlyData={[]}
          />
        ),
        isHidden: !isResourceOwner,
      },
      {
        id: "tasks",
        label: "Tasks",
        icon: <i className="bx bx-task"></i>,
        content: (
          <TasksTab userType="employee" tasks={employee.tasks || []} />
        ),
      },
      {
        id: "properties",
        label: "Properties",
        icon: <i className="bx bx-buildings"></i>,
        content: (
          <PropertiesTab
            userType="employee"
            cuid={cuid}
            properties={(employee.properties || []).map((p: any) => ({
              id: p.propertyId,
              pid: p.pid,
              name: p.name,
              location: p.location,
              units: p.units,
              occupancy: p.occupancy,
              since: p.since,
            }))}
          />
        ),
      },
      {
        id: "maintenance",
        label: "Maintenance",
        icon: <i className="bx bx-wrench"></i>,
        content: (
          <MaintenanceTab
            cuid={cuid}
            items={maintenanceItems}
            isLoading={maintenanceLoading}
          />
        ),
      },
      {
        id: "documents",
        label: "Documents",
        icon: <i className="bx bx-file"></i>,
        content: (
          <DocumentsTab
            userType="employee"
            documents={employee.documents || []}
          />
        ),
        isHidden: !isResourceOwner,
      },
    ];
  }, [employee, isResourceOwner, maintenanceItems, maintenanceLoading, cuid]);

  if (isLoading) {
    return <Loading description="Loading employee details..." size="regular" />;
  }

  if (!employee) {
    return (
      <div className="page">
        <PageHeader
          title="Employee Not Found"
          subtitle={error?.message || "Unable to load employee details."}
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

  const employeeTags = [
    ...employee.profile.roles.map((role: string) => ({
      type: "employment" as const,
      label: role.charAt(0).toUpperCase() + role.slice(1),
      icon: "bx bx-user-check",
    })),
    ...(employee.employeeInfo.tags || []).map((tag: string) => ({
      type: "achievement" as const,
      label: tag,
      icon: "bx bx-award",
    })),
  ];

  const statistics = {
    "Properties Managed": employee.employeeInfo.stats.propertiesManaged,
    "Units Managed": employee.employeeInfo.stats.unitsManaged,
    "Tasks Completed": employee.employeeInfo.stats.tasksCompleted,
    "On Time Rate": employee.employeeInfo.stats.onTimeRate,
    Rating: employee.employeeInfo.stats.rating,
    "Active Tasks": employee.employeeInfo.stats.activeTasks,
  };

  return (
    <div className="page">
      <PageHeader
        title=""
        subtitle=""
        withBreadcrumb={true}
        breadcrumbItems={breadcrumbItems}
        headerBtn={
          <Button
            className="btn btn-default"
            label="Back"
            icon={<i className="bx bx-arrow-back"></i>}
            onClick={onBack}
          />
        }
      />

      <div className="employee-container">
        <UserProfileHeader
          user={{
            personalInfo: {
              fullName: employee.profile.fullName,
              initials: `${employee.profile.firstName?.[0] || ""}${
                employee.profile.lastName?.[0] || ""
              }`,
              avatar: employee.profile.avatar?.url,
            },
            status: employee.profile.isActive ? "active" : "inactive",
            metaInfo: {
              primary: employee.employeeInfo.position,
              secondary:
                employee.employeeInfo.department.charAt(0).toUpperCase() +
                employee.employeeInfo.department.slice(1),
              tertiary: `Employee ID: ${employee.employeeInfo.employeeId} • ${employee.employeeInfo.tenure}`,
            },
            tags: employeeTags,
            statistics: statistics,
          }}
          primaryAction={{
            isVisible: true,
            label: "Send Message",
            icon: <i className="bx bx-message"></i>,
            onClick: onSendMessage,
          }}
          secondaryAction={{
            isVisible: true,
            label: "View Schedule",
            icon: <i className="bx bx-calendar"></i>,
            onClick: onViewSchedule,
          }}
        />

        <div className="employee-tabs">
          <TabContainer
            variant="profile"
            tabItems={tabItems}
            defaultTab={activeTab}
            onChange={onTabChange}
            scrollOnChange={false}
            ariaLabel="Employee information tabs"
          />
        </div>
      </div>
    </div>
  );
}

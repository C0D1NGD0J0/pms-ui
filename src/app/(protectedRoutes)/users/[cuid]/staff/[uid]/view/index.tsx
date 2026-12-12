import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { Skeleton } from "@components/Skeleton";
import { Button } from "@components/FormElements";
import { TabItem } from "@components/Tab/interface";
import { PageHeader } from "@components/PageElements";
import { TabContainer } from "@components/Tab/components";
import { UserProfileHeader } from "@components/UserManagement";
import { EmployeeDetailResponse } from "@interfaces/user.interface";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import {
  MaintenanceTab,
  PropertiesTab,
  DocumentsTab,
  ContactTab,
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
  onTabChange,
}: StaffDetailViewProps) {
  const { hasFeature } = useEntitlements();
  const tabItems: TabItem[] = useMemo(() => {
    if (!employee) return [];
    return [
      {
        id: "overview",
        label: "Overview",
        icon: <Icon name="bx-user" />,
        content: <OverviewTab employee={employee} />,
      },
      {
        id: "contact",
        label: "Contact",
        icon: <Icon name="bx-phone" />,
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
        id: "properties",
        label: "Properties",
        icon: <Icon name="bx-buildings" />,
        content: (
          <PropertiesTab
            userType="employee"
            cuid={cuid}
            properties={(employee.properties || [])
              .filter((p: any) => !!p.pid)
              .map((p: any) => ({
                id: p.pid,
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
        // Hidden when the plan doesn't include this feature
        isHidden: !hasFeature("maintenanceRequestService"),
        label: "Maintenance",
        icon: <Icon name="bx-wrench" />,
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
        icon: <Icon name="bx-file" />,
        content: (
          <DocumentsTab
            userType="employee"
            documents={employee.documents || []}
          />
        ),
        isHidden: !isResourceOwner,
      },
    ];
  }, [
    hasFeature,
    employee,
    isResourceOwner,
    maintenanceItems,
    maintenanceLoading,
    cuid,
  ]);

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
              icon={<Icon name="bx-arrow-back" />}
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
    "Jobs Completed": employee.employeeInfo.stats.tasksCompleted,
    "Active Jobs": employee.employeeInfo.stats.activeTasks,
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
            icon={<Icon name="bx-arrow-back" />}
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
            icon: <Icon name="bx-message" />,
            onClick: onSendMessage,
          }}
          secondaryAction={null}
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

"use client";

import React from "react";
import { formatDate } from "@utils/index";
import { ListItem } from "@components/ListItem/ListItem";
import { EmployeeDetailResponse } from "@interfaces/user.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface OverviewTabProps {
  employee: EmployeeDetailResponse;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ employee }) => {
  const personalInfoItems = [
    { icon: "bx-user", label: "Full Name", value: employee.profile.fullName },
    { icon: "bx-envelope", label: "Email", value: employee.profile.email },
    { icon: "bx-phone", label: "Phone", value: employee.profile.phoneNumber },
  ];

  const employmentItems = [
    {
      icon: "bx-briefcase",
      label: "Position",
      value: employee.employeeInfo.position,
    },
    {
      icon: "bx-building",
      label: "Department",
      value: employee.employeeInfo.department,
    },
    {
      icon: "bx-id-card",
      label: "Employee ID",
      value: employee.employeeInfo.employeeId,
    },
    {
      icon: "bx-calendar",
      label: "Hire Date",
      value: formatDate(employee.employeeInfo.hireDate, {
        displayFormat: "full",
      }),
    },
    {
      icon: "bx-user-check",
      label: "Manager",
      value: employee.employeeInfo.directManager,
    },
  ];

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: "Personal Information" }} />
        <PanelContent>
          <div className="info-list">
            {personalInfoItems.map((item, i) => (
              <ListItem
                key={i}
                variant="info"
                icon={item.icon}
                title={item.label}
                subtitle={item.value || "N/A"}
              />
            ))}
          </div>
        </PanelContent>
      </Panel>
      <Panel>
        <PanelHeader header={{ title: "Employment Details" }} />
        <PanelContent>
          <div className="info-list">
            {employmentItems.map((item, i) => (
              <ListItem
                key={i}
                variant="info"
                icon={item.icon}
                title={item.label}
                subtitle={item.value || "N/A"}
              />
            ))}
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
};

OverviewTab.displayName = "OverviewTab";

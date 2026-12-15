"use client";
import React from "react";
import { RoleTile } from "@components/RoleTile";
import { UseFormReturnType } from "@mantine/form";
import { FormSection } from "@components/FormLayout";
import {
  IInvitationFormData,
  IUserRole,
} from "@interfaces/invitation.interface";

interface RoleSelectionTabProps {
  formData: UseFormReturnType<IInvitationFormData>;
  selectedRole: IUserRole | null;
  selectedDepartment: string;
  isRoleLocked?: boolean;
  onRoleSelect: (role: IUserRole) => void;
  onDepartmentSelect: (dept: string) => void;
  editingInvitation?: any;
}

const departments = [
  {
    value: "operations",
    title: "Operations",
    subtitle: "ASSIGNED TASKS ONLY",
    icon: "bx bx-cog",
  },
  {
    value: "maintenance",
    title: "Maintenance",
    subtitle: "SERVICE & REPAIRS",
    icon: "bx bx-wrench",
  },
  {
    value: "accounting",
    title: "Accounting",
    subtitle: "BILLING & REPORTS",
    icon: "bx bx-calculator",
  },
  {
    value: "security",
    title: "Security",
    subtitle: "ACCESS & GUEST PASSES",
    icon: "bx bx-shield-alt",
  },
];

export const RoleSelectionTab = ({
  formData,
  selectedRole,
  selectedDepartment,
  isRoleLocked = false,
  onRoleSelect,
  onDepartmentSelect,
  editingInvitation,
}: RoleSelectionTabProps) => {
  const isRoleSelectionDisabled =
    editingInvitation?.iuid &&
    (formData.values.status === "draft" ||
      formData.values.status === "pending");

  const roles = [
    {
      value: "manager",
      title: "Manager",
      subtitle: "PROPERTY MANAGER",
      icon: "bx bx-user-pin",
    },
    {
      value: "staff",
      title: "Staff",
      subtitle: "STAFF MEMBER",
      icon: "bx bx-id-card",
    },
    {
      value: "tenant",
      title: "Tenant",
      subtitle: "PROPERTY TENANT",
      icon: "bx bx-home",
    },
    {
      value: "owner",
      title: "Owner",
      subtitle: "UNIT OWNER",
      icon: "bx bx-key",
    },
    {
      value: "vendor",
      title: "Vendor",
      subtitle: "SERVICE PROVIDER",
      icon: "bx bx-building",
    },
  ];

  return (
    <>
      <FormSection
        title="Role Selection"
        description="Choose the appropriate role for this user"
      >
        <div className="role-tiles">
          {roles.map((role) => (
            <RoleTile
              key={role.value}
              title={role.title}
              subtitle={role.subtitle}
              icon={role.icon}
              value={role.value}
              isSelected={selectedRole === role.value}
              disabled={
                (isRoleSelectionDisabled || isRoleLocked) &&
                selectedRole !== role.value
              }
              onClick={() => {
                onRoleSelect(role.value as IUserRole);
              }}
            />
          ))}
        </div>
      </FormSection>

      {selectedRole === "staff" && (
        <FormSection
          title="Department"
          description="Select the department this staff member belongs to"
        >
          <div className="role-tiles">
            {departments.map((dept) => (
              <RoleTile
                key={dept.value}
                title={dept.title}
                subtitle={dept.subtitle}
                icon={dept.icon}
                value={dept.value}
                isSelected={selectedDepartment === dept.value}
                onClick={() => onDepartmentSelect(dept.value)}
              />
            ))}
          </div>
        </FormSection>
      )}
    </>
  );
};

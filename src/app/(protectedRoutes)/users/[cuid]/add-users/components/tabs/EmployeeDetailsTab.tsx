"use client";
import React from "react";
import { Select } from "@components/FormElements";
import { FormSection } from "@components/FormLayout";
import { toDateInputString } from "@utils/dateFormatter";
import { FormInput, FormLabel, FormField } from "@components/FormElements";
import {
  EMPLOYEE_FORM_ROLE_OPTIONS,
  DEPARTMENT_FORM_OPTIONS,
} from "@utils/constants";

import { EmployeeForm } from "./types";

export interface ManagerOption {
  value: string;
  label: string;
}

interface EmployeeDetailsTabProps {
  form: EmployeeForm;
  collapsableSections: boolean;
  /** Supervisor options for reportsTo — values are user uids. */
  managers?: ManagerOption[];
  /** When true reportsTo is marked required (manager/staff invitations). */
  reportsToRequired?: boolean;
  reportsToError?: string;
  /** When true a Role selector is rendered (admin/super-admin edit flow only). */
  allowRoleChange?: boolean;
  /** When true the admin option is included in the role selector (super-admin only). */
  allowAdminRole?: boolean;
  /** When false, employeeId and startDate fields are read-only (super-admin only). */
  allowSensitiveFields?: boolean;
  /** When true, department and permissions are hidden (Manager role). */
  hideRoleScoping?: boolean;
  /** When true the department can be changed (admin/super-admin editing a staff member).
   *  The invite form keeps it read-only — department is picked on the role tab there. */
  allowDepartmentChange?: boolean;
  currentRole?: string;
  pendingRole?: string;
  onRoleChange?: (role: string) => void;
}

export const EmployeeDetailsTab = ({
  form,
  collapsableSections = false,
  managers,
  reportsToRequired = false,
  reportsToError,
  allowRoleChange = false,
  allowAdminRole = false,
  allowSensitiveFields = true,
  hideRoleScoping = false,
  allowDepartmentChange = false,
  currentRole,
  pendingRole,
  onRoleChange,
}: EmployeeDetailsTabProps) => {
  const getEmployeeInfo = () => {
    const values = form.values;
    return (
      (values as { employeeInfo?: Record<string, unknown> }).employeeInfo || {}
    );
  };

  const getFieldValue = (field: string): string => {
    const employeeInfo = getEmployeeInfo();
    const value = employeeInfo[field];
    return typeof value === "string" ? value : "";
  };

  const getStartDate = (): string => {
    const employeeInfo = getEmployeeInfo();
    const startDate = employeeInfo.startDate;
    if (!startDate) return "";

    const date =
      startDate instanceof Date ? startDate : new Date(String(startDate));
    return isNaN(date.getTime()) ? "" : toDateInputString(date);
  };

  const setEmployeeField = (
    field: string,
    value: string | number | Date | null | string[]
  ) => {
    // Type-safe way to call setFieldValue on union form types
    if ("setFieldValue" in form && typeof form.setFieldValue === "function") {
      (form.setFieldValue as (path: string, value: unknown) => void)(
        `employeeInfo.${field}`,
        value
      );
    }
  };

  return (
    <FormSection
      title="Employee Information"
      collapsable={collapsableSections}
      description="Enter employee-specific details"
    >
      <div className="form-fields">
        <FormField>
          <FormLabel
            htmlFor="employeeId"
            label={
              allowSensitiveFields ? "Employee ID" : "Employee ID (read-only)"
            }
          />
          <FormInput
            id="employeeId"
            type="text"
            name="employeeId"
            placeholder="Enter employee ID"
            value={getFieldValue("employeeId")}
            onChange={(e) => setEmployeeField("employeeId", e.target.value)}
            disabled={!allowSensitiveFields}
          />
        </FormField>
        <FormField>
          <FormLabel htmlFor="jobTitle" label="Job Title *" />
          <FormInput
            id="jobTitle"
            type="text"
            name="jobTitle"
            placeholder="Enter job title"
            value={getFieldValue("jobTitle")}
            onChange={(e) => setEmployeeField("jobTitle", e.target.value)}
            required
          />
        </FormField>
      </div>

      {!hideRoleScoping && (
        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="department" label="Department" />
            <Select
              id="department"
              name="department"
              value={getFieldValue("department")}
              onChange={(
                value: string | React.ChangeEvent<HTMLSelectElement>
              ) =>
                setEmployeeField(
                  "department",
                  typeof value === "string" ? value : value.target.value
                )
              }
              options={DEPARTMENT_FORM_OPTIONS}
              disabled={!allowDepartmentChange}
            />
            {allowDepartmentChange && (
              <small className="field-hint">
                Sets what this staff member can access. Their current session
                ends so the change applies right away.
              </small>
            )}
          </FormField>
        </div>
      )}

      <div className="form-fields">
        <FormField error={{ msg: reportsToError ?? "", touched: true }}>
          <FormLabel
            htmlFor="reportsTo"
            label={reportsToRequired ? "Reports To *" : "Reports To"}
            tooltip="Direct supervisor — used for approval workflows and organizational hierarchy"
          />
          <Select
            id="reportsTo"
            name="reportsTo"
            value={getFieldValue("reportsTo")}
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              setEmployeeField(
                "reportsTo",
                typeof value === "string" ? value : value.target.value
              )
            }
            options={[
              { value: "", label: "Select supervisor" },
              ...(managers ?? []),
            ]}
            searchable
            searchPlaceholder="Search by name..."
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField>
          <FormLabel
            htmlFor="employeeStartDate"
            label={
              allowSensitiveFields ? "Start Date" : "Start Date (read-only)"
            }
          />
          <FormInput
            id="employeeStartDate"
            type="date"
            name="employeeStartDate"
            value={getStartDate()}
            onChange={(e) =>
              setEmployeeField(
                "startDate",
                e.target.value ? new Date(e.target.value) : null
              )
            }
            disabled={!allowSensitiveFields}
          />
        </FormField>
      </div>

      {allowRoleChange && (
        <div className="form-fields">
          <FormField>
            <FormLabel
              htmlFor="employeeRole"
              label="Role *"
              tooltip="Determines access level and permissions within the system"
            />
            <Select
              id="employeeRole"
              name="employeeRole"
              value={pendingRole ?? currentRole ?? ""}
              onChange={(
                value: string | React.ChangeEvent<HTMLSelectElement>
              ) => {
                const v =
                  typeof value === "string" ? value : value.target.value;
                onRoleChange?.(v);
              }}
              options={EMPLOYEE_FORM_ROLE_OPTIONS.filter(
                (opt) => allowAdminRole || opt.value !== "admin"
              )}
            />
            <small className="form-field-hint">
              Role determines base access. Department refines it for staff
              users.
            </small>
          </FormField>
        </div>
      )}
    </FormSection>
  );
};

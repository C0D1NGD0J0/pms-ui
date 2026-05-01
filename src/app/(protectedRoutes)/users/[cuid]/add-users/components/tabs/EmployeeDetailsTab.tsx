"use client";
import React from "react";
import { FormSection } from "@components/FormLayout";
import { Checkbox, Select } from "@components/FormElements";
import { FormInput, FormLabel, FormField } from "@components/FormElements";

import { EmployeeForm } from "./types";

export interface ManagerOption {
  value: string;
  label: string;
}

// Derives the best department from a set of checked permission IDs.
// Priority: billing/reports → accounting, maintenance → maintenance,
// users/properties/tenants → management (broadest), otherwise operations.
function deriveDepartment(perms: string[]): string {
  if (perms.includes("billing") || perms.includes("reports"))
    return "accounting";
  if (perms.includes("maintenance") && perms.length === 1) return "maintenance";
  if (
    perms.includes("users") ||
    perms.includes("properties") ||
    perms.includes("tenants")
  )
    return "management";
  if (perms.length > 0) return "operations";
  return "";
}

interface EmployeeDetailsTabProps {
  form: EmployeeForm;
  collapsableSections: boolean;
  managers?: ManagerOption[];
  /** When true a Role selector is rendered (admin/super-admin edit flow only). */
  allowRoleChange?: boolean;
  /** When true the admin option is included in the role selector (super-admin only). */
  allowAdminRole?: boolean;
  /** When false, employeeId and startDate fields are read-only (super-admin only). */
  allowSensitiveFields?: boolean;
  currentRole?: string;
  pendingRole?: string;
  onRoleChange?: (role: string) => void;
}

export const EmployeeDetailsTab = ({
  form,
  collapsableSections = false,
  managers,
  allowRoleChange = false,
  allowAdminRole = false,
  allowSensitiveFields = true,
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

  const getPermissions = (): string[] => {
    const employeeInfo = getEmployeeInfo();
    const permissions = employeeInfo.permissions;
    return Array.isArray(permissions)
      ? permissions.filter((p): p is string => typeof p === "string")
      : [];
  };

  // When a permission checkbox is toggled, sync both the permissions array
  // AND the department field to the best matching department so the backend
  // actually enforces the access (permissions.json derives access from department).
  const handlePermissionChange = (id: string, checked: boolean) => {
    const current = getPermissions();
    const next = checked ? [...current, id] : current.filter((p) => p !== id);
    setEmployeeField("permissions", next);

    // Derive the best department from the updated set and always sync it,
    // including clearing it when all permissions are unchecked.
    const dept = deriveDepartment(next);
    setEmployeeField("department", dept);
  };

  const getStartDate = (): string => {
    const employeeInfo = getEmployeeInfo();
    const startDate = employeeInfo.startDate;
    if (!startDate) return "";

    const date =
      startDate instanceof Date ? startDate : new Date(String(startDate));
    return isNaN(date.getTime()) ? "" : date.toISOString().split("T")[0];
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

      <div className="form-fields">
        <FormField>
          <FormLabel htmlFor="department" label="Department" />
          <Select
            id="department"
            name="department"
            value={getFieldValue("department")}
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              setEmployeeField(
                "department",
                typeof value === "string" ? value : value.target.value
              )
            }
            options={[
              { value: "", label: "Select department" },
              { value: "management", label: "Management" },
              { value: "maintenance", label: "Maintenance" },
              { value: "operations", label: "Operations" },
              { value: "accounting", label: "Accounting" },
              { value: "security", label: "Security" },
              { value: "other", label: "Other" },
            ]}
          />
        </FormField>
        <FormField>
          <FormLabel htmlFor="reportsTo" label="Reports To" />
          {managers ? (
            <Select
              id="reportsTo"
              name="reportsTo"
              value={getFieldValue("reportsTo")}
              onChange={(
                value: string | React.ChangeEvent<HTMLSelectElement>
              ) =>
                setEmployeeField(
                  "reportsTo",
                  typeof value === "string" ? value : value.target.value
                )
              }
              options={[{ value: "", label: "Select supervisor" }, ...managers]}
              searchable
              searchPlaceholder="Search by name..."
            />
          ) : (
            <FormInput
              id="reportsTo"
              type="text"
              name="reportsTo"
              placeholder="Enter supervisor name"
              value={getFieldValue("reportsTo")}
              onChange={(e) => setEmployeeField("reportsTo", e.target.value)}
            />
          )}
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
            <FormLabel htmlFor="employeeRole" label="Role *" />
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
              options={[
                {
                  value: "staff",
                  label: "Staff — Read-only, department-scoped",
                },
                { value: "manager", label: "Manager — Full operations access" },
                ...(allowAdminRole
                  ? [{ value: "admin", label: "Admin — Full system access" }]
                  : []),
              ]}
            />
            <small className="form-field-hint">
              Role determines base access. Department refines it for staff
              users.
            </small>
          </FormField>
        </div>
      )}

      <div className="form-fields">
        <FormField fullWidth>
          <FormLabel htmlFor="permissions" label="Permissions" />
          <div className="services-grid">
            {[
              { id: "properties", label: "Properties" },
              { id: "tenants", label: "Tenants" },
              { id: "maintenance", label: "Maintenance" },
              { id: "reports", label: "Reports" },
              { id: "billing", label: "Billing" },
              { id: "users", label: "User Management" },
            ].map((permission) => (
              <div key={permission.id} className="service-item">
                <Checkbox
                  id={`perm-${permission.id}`}
                  name="employeeInfo.permissions"
                  checked={getPermissions().includes(permission.id)}
                  onChange={(e) =>
                    handlePermissionChange(permission.id, e.target.checked)
                  }
                  label={permission.label}
                />
              </div>
            ))}
          </div>
        </FormField>
      </div>
    </FormSection>
  );
};

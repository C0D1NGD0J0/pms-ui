import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@tests/utils/test-utils";
import { EmployeeDetailsTab } from "@app/(protectedRoutes)/users/[cuid]/add-users/components/tabs/EmployeeDetailsTab";

// Minimal Mantine-compatible form shape used across tests.
function makeMockForm(overrides: Record<string, unknown> = {}) {
  return {
    values: {
      employeeInfo: {
        employeeId: "EMP-001",
        jobTitle: "Property Manager",
        department: "operations",
        reportsTo: "SUPMGR000001",
        startDate: new Date("2023-06-01"),
        permissions: ["properties", "tenants"],
        ...overrides,
      },
    },
    setFieldValue: jest.fn(),
  };
}

const defaultManagers = [
  { value: "SUPMGR000001", label: "Bob Manager" },
  { value: "SUPADM000001", label: "Carol Admin" },
];

describe("EmployeeDetailsTab", () => {
  // ── Sensitive fields access control ────────────────────────────────────

  describe("allowSensitiveFields prop", () => {
    it("renders employeeId field as enabled when allowSensitiveFields=true", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowSensitiveFields={true}
        />
      );

      expect(
        screen.getByRole("textbox", { name: /employee id/i })
      ).not.toBeDisabled();
    });

    it("renders employeeId field as disabled when allowSensitiveFields=false", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowSensitiveFields={false}
        />
      );

      expect(
        screen.getByRole("textbox", { name: /employee id/i })
      ).toBeDisabled();
      expect(
        screen.getByText(/employee id \(read-only\)/i)
      ).toBeInTheDocument();
    });

    it("renders start date field as disabled when allowSensitiveFields=false", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowSensitiveFields={false}
        />
      );

      const trigger = document.querySelector(
        "#employeeStartDate .date-picker__trigger"
      ) as HTMLElement;
      expect(trigger).toHaveClass("is-disabled");
      expect(screen.getByText(/start date \(read-only\)/i)).toBeInTheDocument();
    });

    it("renders start date as enabled when allowSensitiveFields=true", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowSensitiveFields={true}
        />
      );

      const trigger = document.querySelector(
        "#employeeStartDate .date-picker__trigger"
      ) as HTMLElement;
      expect(trigger).not.toHaveClass("is-disabled");
    });

    it("picks the start date with the DatePicker and writes it to the form", () => {
      const form = makeMockForm({
        startDate: new Date("2023-06-15T12:00:00Z"),
      });
      render(
        <EmployeeDetailsTab
          form={form as any}
          collapsableSections={false}
          allowSensitiveFields={true}
        />
      );

      const trigger = document.querySelector(
        "#employeeStartDate .date-picker__trigger"
      ) as HTMLElement;
      expect(trigger).toHaveTextContent("Jun 15, 2023");

      fireEvent.click(trigger);
      fireEvent.click(screen.getByRole("button", { name: "June 20, 2023" }));

      expect(form.setFieldValue).toHaveBeenCalledWith(
        "employeeInfo.startDate",
        new Date("2023-06-20")
      );
    });
  });

  // ── Role selector visibility ────────────────────────────────────────────

  describe("allowRoleChange prop", () => {
    it("hides role selector when allowRoleChange=false (default)", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
        />
      );

      expect(screen.queryByLabelText(/role \*/i)).not.toBeInTheDocument();
    });

    it("shows role selector when allowRoleChange=true", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowRoleChange={true}
          currentRole="staff"
        />
      );

      expect(
        screen.queryAllByText(/role determines base access/i).length
      ).toBeGreaterThan(0);
    });

    it("includes admin option when allowAdminRole=true", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowRoleChange={true}
          allowAdminRole={true}
          currentRole="staff"
        />
      );

      // The custom Select only renders option <li>s when the dropdown is open.
      const trigger = document.getElementById("employeeRole");
      fireEvent.click(trigger!);
      expect(
        screen.getByText(/admin — full system access/i)
      ).toBeInTheDocument();
    });

    it("excludes admin option when allowAdminRole=false", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowRoleChange={true}
          allowAdminRole={false}
          currentRole="staff"
        />
      );

      // Even after opening, admin option should not be present.
      const trigger = document.getElementById("employeeRole");
      fireEvent.click(trigger!);
      expect(
        screen.queryByText(/admin — full system access/i)
      ).not.toBeInTheDocument();
    });

    it("calls onRoleChange when role is selected", () => {
      const onRoleChange = jest.fn();
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowRoleChange={true}
          currentRole="staff"
          onRoleChange={onRoleChange}
        />
      );

      // Open the custom Select dropdown by clicking the trigger button.
      const trigger = document.getElementById("employeeRole");
      fireEvent.click(trigger!);

      // Click the "Manager" option <li> to fire onRoleChange.
      const managerOption = screen.getByText(
        /manager — full operations access/i
      );
      fireEvent.click(managerOption);

      expect(onRoleChange).toHaveBeenCalledWith("manager");
    });
  });

  // ── Reports To dropdown ─────────────────────────────────────────────────

  describe("reportsTo field", () => {
    it("renders the supervisor Select (never free text) when no managers array is provided", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm({ reportsTo: "" }) as any}
          collapsableSections={false}
        />
      );

      expect(screen.getByText(/select supervisor/i)).toBeInTheDocument();
      expect(
        screen.queryByPlaceholderText(/enter supervisor name/i)
      ).not.toBeInTheDocument();
    });

    it("stores the picked supervisor's uid in employeeInfo.reportsTo", () => {
      const form = makeMockForm({ reportsTo: "" });
      render(
        <EmployeeDetailsTab
          form={form as any}
          collapsableSections={false}
          managers={defaultManagers}
        />
      );

      fireEvent.click(document.getElementById("reportsTo")!);
      fireEvent.click(screen.getByText("Carol Admin"));

      expect(form.setFieldValue).toHaveBeenCalledWith(
        "employeeInfo.reportsTo",
        "SUPADM000001"
      );
    });

    it("marks the field required and shows its error when reportsToRequired", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm({ reportsTo: "" }) as any}
          collapsableSections={false}
          managers={defaultManagers}
          reportsToRequired
          reportsToError="Select who this person reports to"
        />
      );

      expect(screen.getByText("Reports To *")).toBeInTheDocument();
      expect(
        screen.getByText("Select who this person reports to")
      ).toBeInTheDocument();
    });

    it("leaves the field optional by default", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          managers={defaultManagers}
        />
      );

      expect(screen.getByText("Reports To")).toBeInTheDocument();
      expect(screen.queryByText("Reports To *")).not.toBeInTheDocument();
    });
  });

  // ── Always-editable fields ──────────────────────────────────────────────

  describe("fields always editable by admin", () => {
    it("renders jobTitle as enabled regardless of allowSensitiveFields", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowSensitiveFields={false}
        />
      );

      expect(
        screen.getByRole("textbox", { name: /job title/i })
      ).not.toBeDisabled();
    });

    it("enables the department select when allowDepartmentChange is set", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowDepartmentChange
        />
      );

      const deptSelect = document.getElementById(
        "department"
      ) as HTMLSelectElement;
      expect(deptSelect).not.toBeDisabled();
      expect(
        screen.getByText(/sets what this staff member can access/i)
      ).toBeInTheDocument();
    });

    it("renders department select as disabled", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowSensitiveFields={false}
        />
      );

      const deptSelect = document.getElementById(
        "department"
      ) as HTMLSelectElement;
      expect(deptSelect).toBeDisabled();
    });
  });
});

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
        reportsTo: "sup-uid-mgr",
        startDate: new Date("2023-06-01"),
        permissions: ["properties", "tenants"],
        ...overrides,
      },
    },
    setFieldValue: jest.fn(),
  };
}

const defaultManagers = [
  { value: "sup-uid-mgr", label: "Bob Manager" },
  { value: "sup-uid-adm", label: "Carol Admin" },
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
    });

    it("shows read-only label on employeeId when allowSensitiveFields=false", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowSensitiveFields={false}
        />
      );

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

      // The date input is identified by its id
      const dateInput = document.getElementById(
        "employeeStartDate"
      ) as HTMLInputElement;
      expect(dateInput).toBeDisabled();
    });

    it("shows read-only label on start date when allowSensitiveFields=false", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowSensitiveFields={false}
        />
      );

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

      const dateInput = document.getElementById(
        "employeeStartDate"
      ) as HTMLInputElement;
      expect(dateInput).not.toBeDisabled();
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

    it("always includes staff and manager options when allowRoleChange=true", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
          allowRoleChange={true}
          currentRole="staff"
        />
      );

      // Open the dropdown first — options are only rendered when isOpen=true.
      // When currentRole="staff", the trigger button also shows the selected label
      // so there can be multiple elements matching the text; queryAllByText handles that.
      const trigger = document.getElementById("employeeRole");
      fireEvent.click(trigger!);
      expect(
        screen.queryAllByText(/staff — read-only/i).length
      ).toBeGreaterThan(0);
      expect(
        screen.queryAllByText(/manager — full operations access/i).length
      ).toBeGreaterThan(0);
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
    it("renders a text input when no managers array is provided", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm() as any}
          collapsableSections={false}
        />
      );

      expect(
        screen.getByPlaceholderText(/enter supervisor name/i)
      ).toBeInTheDocument();
    });

    it("renders a Select when managers array is provided", () => {
      // Use empty reportsTo so no option matches and the placeholder text is shown
      // inside the custom Select trigger button span.
      render(
        <EmployeeDetailsTab
          form={makeMockForm({ reportsTo: "" }) as any}
          collapsableSections={false}
          managers={defaultManagers}
        />
      );

      // Placeholder "Select supervisor" is rendered inside the button span when
      // no option value matches — confirms a Select (not plain input) was rendered.
      expect(screen.getByText(/select supervisor/i)).toBeInTheDocument();
      // Also confirm the plain-text fallback input is NOT present.
      expect(
        screen.queryByPlaceholderText(/enter supervisor name/i)
      ).not.toBeInTheDocument();
    });
  });

  // ── Permission checkboxes & department derivation ───────────────────────

  describe("permission checkboxes", () => {
    it("pre-checks permissions from form state", () => {
      render(
        <EmployeeDetailsTab
          form={makeMockForm({ permissions: ["properties", "tenants"] }) as any}
          collapsableSections={false}
        />
      );

      const propertiesBox = screen.getByRole("checkbox", {
        name: /properties/i,
      });
      const tenantsBox = screen.getByRole("checkbox", { name: /tenants/i });
      const maintenanceBox = screen.getByRole("checkbox", {
        name: /maintenance/i,
      });

      expect(propertiesBox).toBeChecked();
      expect(tenantsBox).toBeChecked();
      expect(maintenanceBox).not.toBeChecked();
    });

    it("calls setFieldValue for permissions when a checkbox is toggled", () => {
      const form = makeMockForm({ permissions: [] });
      render(
        <EmployeeDetailsTab form={form as any} collapsableSections={false} />
      );

      const maintenanceBox = screen.getByRole("checkbox", {
        name: /maintenance/i,
      });
      fireEvent.click(maintenanceBox);

      expect(form.setFieldValue).toHaveBeenCalledWith(
        "employeeInfo.permissions",
        expect.arrayContaining(["maintenance"])
      );
    });

    it("syncs department to accounting when billing is checked", () => {
      const form = makeMockForm({ permissions: [] });
      render(
        <EmployeeDetailsTab form={form as any} collapsableSections={false} />
      );

      const billingBox = screen.getByRole("checkbox", { name: /billing/i });
      fireEvent.click(billingBox);

      expect(form.setFieldValue).toHaveBeenCalledWith(
        "employeeInfo.department",
        "accounting"
      );
    });

    it("syncs department to management when users checkbox is checked", () => {
      const form = makeMockForm({ permissions: [] });
      render(
        <EmployeeDetailsTab form={form as any} collapsableSections={false} />
      );

      const usersBox = screen.getByRole("checkbox", {
        name: /user management/i,
      });
      fireEvent.click(usersBox);

      expect(form.setFieldValue).toHaveBeenCalledWith(
        "employeeInfo.department",
        "management"
      );
    });

    it("clears department when all permissions are unchecked", () => {
      const form = makeMockForm({ permissions: ["maintenance"] });
      render(
        <EmployeeDetailsTab form={form as any} collapsableSections={false} />
      );

      const maintenanceBox = screen.getByRole("checkbox", {
        name: /maintenance/i,
      });
      fireEvent.click(maintenanceBox);

      // deriveDepartment returns "" when permissions are empty — the component
      // always syncs the department (including clearing it with "").
      expect(form.setFieldValue).toHaveBeenCalledWith(
        "employeeInfo.department",
        ""
      );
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

    it("renders department select as enabled regardless of allowSensitiveFields", () => {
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
      expect(deptSelect).not.toBeDisabled();
    });
  });
});

import React from "react";
import { useForm } from "@mantine/form";
import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import {
  PropertyFormValues,
  OwnershipType,
} from "@interfaces/property.interface";
import { OwnerTab } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/OwnerTab";

jest.mock("@components/FormElements", () => {
  const actual = jest.requireActual("@components/FormElements");
  return {
    ...actual,
    Select: ({ id, options, value, onChange, disabled }: any) => (
      <select
        data-testid={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e)}
      >
        {options.map((o: any) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    ),
    DatePicker: ({ id, name, value, onChange }: any) => (
      <button
        type="button"
        data-testid={id}
        data-value={value}
        onClick={() => onChange("2027-01-15", name)}
      >
        pick date
      </button>
    ),
  };
});

type OwnerValues = Pick<PropertyFormValues, "owner" | "authorization">;

let latestValues: OwnerValues;
const handleOnChangeSpy = jest.fn();

const buildValues = (overrides: Partial<OwnerValues> = {}): OwnerValues => ({
  owner: {
    type: "company_owned",
    name: "",
    email: "",
    phone: "",
    notes: "",
  },
  authorization: { isActive: true, expiresAt: "", notes: "" },
  ...overrides,
});

interface HarnessProps {
  initialValues?: OwnerValues;
  errors?: Record<string, string>;
}

function Harness({ initialValues = buildValues(), errors }: HarnessProps) {
  const form = useForm<PropertyFormValues>({
    initialValues: initialValues as PropertyFormValues,
    initialErrors: errors,
  });
  latestValues = form.values;

  const handleOnChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement> | string,
    field?: string
  ) => {
    handleOnChangeSpy(event, field);
    if (typeof event === "string") {
      if (field) form.setFieldValue(field, event);
      return;
    }
    form.setFieldValue(event.target.name, event.target.value);
  };

  return (
    <OwnerTab
      permission={{} as any}
      form={form as any}
      handleOnChange={handleOnChange}
    />
  );
}

const renderWithOwnerType = (type: OwnershipType) =>
  render(
    <Harness
      initialValues={buildValues({
        owner: { ...buildValues().owner!, type },
      })}
    />
  );

describe("OwnerTab", () => {
  beforeEach(() => handleOnChangeSpy.mockClear());

  describe("ownership type", () => {
    it.each([
      ["company_owned", "Company Owned"],
      ["external_owner", "External Owner"],
      ["self_owned", "Self Owned"],
    ] as const)(
      "shows %s in a disabled select",
      (ownershipType, expectedLabel) => {
        renderWithOwnerType(ownershipType);
        const select = screen.getByTestId("ownerType") as HTMLSelectElement;

        expect(select).toBeDisabled();
        expect(select.value).toBe(ownershipType);
        expect(select.selectedOptions[0].textContent).toBe(expectedLabel);
      }
    );

    it("defaults to company_owned when no owner is set", () => {
      render(
        <Harness
          initialValues={{ authorization: buildValues().authorization }}
        />
      );
      expect((screen.getByTestId("ownerType") as HTMLSelectElement).value).toBe(
        "company_owned"
      );
    });

    it("does not propagate changes from the ownership type select", () => {
      renderWithOwnerType("company_owned");
      fireEvent.change(screen.getByTestId("ownerType"), {
        target: { value: "external_owner" },
      });

      expect(handleOnChangeSpy).not.toHaveBeenCalled();
      expect(latestValues.owner?.type).toBe("company_owned");
    });
  });

  describe("owner details", () => {
    it("renders the owner details section and fields", () => {
      renderWithOwnerType("company_owned");

      expect(screen.getByText("Owner Details")).toBeInTheDocument();
      expect(
        screen.getByPlaceholderText("Property owner name")
      ).toBeInTheDocument();
      expect(
        screen.getByPlaceholderText("owner@example.com")
      ).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Phone number")).toBeInTheDocument();
      expect(
        screen.getByPlaceholderText("Additional notes about ownership")
      ).toBeInTheDocument();
    });

    it("no longer renders the removed Tax ID field", () => {
      renderWithOwnerType("external_owner");
      expect(screen.queryByText("Tax ID")).not.toBeInTheDocument();
      expect(
        screen.queryByPlaceholderText("Tax identification number")
      ).not.toBeInTheDocument();
    });

    it("prefills owner fields from form values", () => {
      render(
        <Harness
          initialValues={buildValues({
            owner: {
              type: "external_owner",
              name: "Jane Doe",
              email: "jane@example.com",
              phone: "555-0100",
              notes: "Prefers email",
            },
          })}
        />
      );

      expect(screen.getByDisplayValue("Jane Doe")).toBeInTheDocument();
      expect(screen.getByDisplayValue("jane@example.com")).toBeInTheDocument();
      expect(screen.getByDisplayValue("555-0100")).toBeInTheDocument();
      expect(screen.getByDisplayValue("Prefers email")).toBeInTheDocument();
    });

    it.each([
      ["Property owner name", "owner.name", "name", "Jane Doe"],
      ["owner@example.com", "owner.email", "email", "jane@example.com"],
      ["Phone number", "owner.phone", "phone", "555-0100"],
    ] as const)(
      "typing in %s updates %s",
      (placeholder, fieldPath, ownerKey, typed) => {
        renderWithOwnerType("company_owned");
        const input = screen.getByPlaceholderText(placeholder);
        expect(input).toHaveAttribute("name", fieldPath);

        fireEvent.change(input, { target: { value: typed } });

        expect(latestValues.owner?.[ownerKey]).toBe(typed);
      }
    );

    it("owner notes is a textarea that passes its value and field path", () => {
      renderWithOwnerType("company_owned");
      const notes = screen.getByPlaceholderText(
        "Additional notes about ownership"
      );
      expect(notes.tagName).toBe("TEXTAREA");
      expect(notes).toHaveAttribute("maxLength", "500");

      fireEvent.change(notes, { target: { value: "Some notes" } });

      expect(handleOnChangeSpy).toHaveBeenCalledWith(
        "Some notes",
        "owner.notes"
      );
      expect(latestValues.owner?.notes).toBe("Some notes");
    });

    it("displays owner validation errors", () => {
      render(
        <Harness
          errors={{
            "owner.name": "Owner name is required",
            "owner.email": "Invalid email",
            "owner.phone": "Invalid phone",
            "owner.notes": "Notes too long",
          }}
        />
      );

      expect(screen.getByText("Owner name is required")).toBeInTheDocument();
      expect(screen.getByText("Invalid email")).toBeInTheDocument();
      expect(screen.getByText("Invalid phone")).toBeInTheDocument();
      expect(screen.getByText("Notes too long")).toBeInTheDocument();
    });
  });

  describe("management authorization", () => {
    it.each(["company_owned", "self_owned"] as const)(
      "is hidden for %s properties",
      (ownershipType) => {
        renderWithOwnerType(ownershipType);
        expect(
          screen.queryByText("Management Authorization")
        ).not.toBeInTheDocument();
        expect(screen.queryByRole("switch")).not.toBeInTheDocument();
      }
    );

    it("is shown for external_owner properties", () => {
      renderWithOwnerType("external_owner");

      expect(screen.getByText("Management Authorization")).toBeInTheDocument();
      expect(screen.getByText("Authorization Active")).toBeInTheDocument();
      expect(screen.getByRole("switch")).toBeInTheDocument();
      expect(screen.getByTestId("authExpiresAt")).toBeInTheDocument();
      expect(
        screen.getByPlaceholderText("Notes about management authorization")
      ).toBeInTheDocument();
    });

    it("renders the toggle on when authorization is active", () => {
      renderWithOwnerType("external_owner");
      expect(screen.getByRole("switch")).toHaveAttribute(
        "aria-checked",
        "true"
      );
    });

    it("defaults the toggle to on when authorization is missing", () => {
      render(
        <Harness
          initialValues={{
            owner: { ...buildValues().owner!, type: "external_owner" },
          }}
        />
      );
      expect(screen.getByRole("switch")).toHaveAttribute(
        "aria-checked",
        "true"
      );
    });

    it("renders the toggle off when authorization is inactive", () => {
      render(
        <Harness
          initialValues={buildValues({
            owner: { ...buildValues().owner!, type: "external_owner" },
            authorization: { isActive: false, expiresAt: "", notes: "" },
          })}
        />
      );
      expect(screen.getByRole("switch")).toHaveAttribute(
        "aria-checked",
        "false"
      );
    });

    it("clicking the toggle stores a boolean in authorization.isActive", () => {
      renderWithOwnerType("external_owner");
      fireEvent.click(screen.getByRole("switch"));

      expect(latestValues.authorization?.isActive).toBe(false);
    });

    it("the toggle can be switched off and back on", () => {
      renderWithOwnerType("external_owner");
      const toggle = screen.getByRole("switch");

      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-checked", "false");

      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-checked", "true");
      expect(latestValues.authorization?.isActive).toBe(true);
    });

    it("picking an expiry date updates authorization.expiresAt", () => {
      renderWithOwnerType("external_owner");
      fireEvent.click(screen.getByTestId("authExpiresAt"));

      expect(handleOnChangeSpy).toHaveBeenCalledWith(
        "2027-01-15",
        "authorization.expiresAt"
      );
      expect(latestValues.authorization?.expiresAt).toBe("2027-01-15");
      expect(screen.getByTestId("authExpiresAt")).toHaveAttribute(
        "data-value",
        "2027-01-15"
      );
    });

    it("authorization notes is a textarea that updates authorization.notes", () => {
      renderWithOwnerType("external_owner");
      const notes = screen.getByPlaceholderText(
        "Notes about management authorization"
      );
      expect(notes.tagName).toBe("TEXTAREA");

      fireEvent.change(notes, { target: { value: "Signed 2026" } });

      expect(handleOnChangeSpy).toHaveBeenCalledWith(
        "Signed 2026",
        "authorization.notes"
      );
      expect(latestValues.authorization?.notes).toBe("Signed 2026");
    });

    it("displays authorization validation errors", () => {
      render(
        <Harness
          initialValues={buildValues({
            owner: { ...buildValues().owner!, type: "external_owner" },
          })}
          errors={{
            "authorization.expiresAt": "Expiry must be in the future",
            "authorization.notes": "Authorization notes too long",
          }}
        />
      );

      expect(
        screen.getByText("Expiry must be in the future")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Authorization notes too long")
      ).toBeInTheDocument();
    });
  });
});

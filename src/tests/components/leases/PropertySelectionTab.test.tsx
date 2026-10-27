import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { PropertySelectionTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/PropertySelectionTab";

// Render the options plainly so the labels and disabled flags can be asserted
jest.mock("@components/FormElements", () => ({
  FormField: ({ children }: any) => <div>{children}</div>,
  FormLabel: ({ label }: any) => <label>{label}</label>,
  Tooltip: ({ children }: any) => <>{children}</>,
  Select: ({ options }: any) => (
    <ul>
      {options.map((option: any) => (
        <li key={option.value} data-disabled={String(!!option.disabled)}>
          {option.label}
        </li>
      ))}
    </ul>
  ),
}));

const leaseForm = {
  values: { property: { pid: "", puid: "", managedBy: "" } },
  errors: {},
  isTouched: () => false,
} as any;

const option = (
  pid: string,
  name: string,
  leasingBlockedReason: any = null
) => ({
  value: pid,
  label: `${name} - 1 Main St`,
  disabled: !!leasingBlockedReason,
  property: {
    pid,
    name,
    address: "1 Main St",
    propertyType: "house",
    leasingBlockedReason,
  },
});

const renderTab = (propertyOptions: any[]) =>
  render(
    <PropertySelectionTab
      leaseForm={leaseForm}
      handleOnChange={jest.fn()}
      propertyOptions={propertyOptions}
      unitOptions={[]}
      managerOptions={[]}
      selectedProperty={null}
      isLoading={false}
      filteredProperties={[]}
      filteredCount={0}
      cuid="CLIENT000001"
    />
  );

describe("PropertySelectionTab — properties that fail the ownership checks", () => {
  it("lists them disabled with the reason and says how many can't be leased yet", () => {
    renderTab([
      option("PROPERTY0001", "Maple Court"),
      option("PROPERTY0002", "Imported Villa", "ownership_unverified"),
    ]);

    expect(screen.getByText("Maple Court - 1 Main St")).toHaveAttribute(
      "data-disabled",
      "false"
    );
    expect(
      screen.getByText(
        "Imported Villa - 1 Main St (ownership verification required)"
      )
    ).toHaveAttribute("data-disabled", "true");
    expect(
      screen.getByText("1 property can't be leased yet")
    ).toBeInTheDocument();
    // Each blocked property is named with its reason and links to its own page
    expect(
      screen.getByRole("link", { name: "Imported Villa" })
    ).toHaveAttribute("href", "/properties/CLIENT000001/PROPERTY0002");
    expect(
      screen.getByText("— ownership verification required")
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Maple Court" })
    ).not.toBeInTheDocument();
  });

  it("shows no notice when every property can be leased", () => {
    renderTab([option("PROPERTY0001", "Maple Court")]);

    expect(screen.queryByText(/can't be leased yet/)).not.toBeInTheDocument();
  });
});

import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { PropertySelectionTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/PropertySelectionTab";

// Render the options plainly so the labels and disabled flags can be asserted
jest.mock("@components/FormElements", () => ({
  FormField: ({ children }: any) => <div>{children}</div>,
  FormLabel: ({ label }: any) => <label>{label}</label>,
  Tooltip: ({ children }: any) => <>{children}</>,
  Button: jest.requireActual("@components/FormElements/Button").Button,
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

describe("PropertySelectionTab — long property lists in the notices", () => {
  const blocked = Array.from({ length: 5 }, (_, i) =>
    option(`PROPERTY000${i}`, `Blocked ${i}`, "ownership_unverified")
  );

  it("shows the first three and a toggle for the rest", () => {
    renderTab(blocked);

    expect(
      screen.getByText("5 properties can't be leased yet")
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Blocked 2" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Blocked 3" })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "+2 more" }));
    expect(screen.getByRole("link", { name: "Blocked 4" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show less" }));
    expect(
      screen.queryByRole("link", { name: "Blocked 4" })
    ).not.toBeInTheDocument();
  });

  it("collapses the properties that need units the same way", () => {
    render(
      <PropertySelectionTab
        leaseForm={leaseForm}
        handleOnChange={jest.fn()}
        propertyOptions={[]}
        unitOptions={[]}
        managerOptions={[]}
        selectedProperty={null}
        isLoading={false}
        filteredProperties={
          Array.from({ length: 4 }, (_, i) => ({
            pid: `HIDDEN000${i}`,
            name: `Needs Units ${i}`,
            propertyType: "condominium",
          })) as any
        }
        filteredCount={4}
        cuid="CLIENT000001"
      />
    );

    expect(screen.getByText("Needs Units 2")).toBeInTheDocument();
    expect(screen.queryByText("Needs Units 3")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+1 more" })).toBeInTheDocument();
  });

  it("adds no toggle for a short list", () => {
    renderTab(blocked.slice(0, 3));

    expect(
      screen.queryByRole("button", { name: /more/ })
    ).not.toBeInTheDocument();
  });
});

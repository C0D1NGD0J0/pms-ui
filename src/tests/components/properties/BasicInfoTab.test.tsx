import React from "react";
import { useForm } from "@mantine/form";
import { render, screen } from "@testing-library/react";
import { PropertyFormValues } from "@interfaces/property.interface";
import { BasicInfoTab } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/BasicInfoTab";

jest.mock("@components/FormElements", () => ({
  ...jest.requireActual("@components/FormElements"),
  GooglePlacesAutocomplete: ({
    disabled,
    id,
  }: {
    disabled?: boolean;
    id: string;
  }) => <input data-testid={id} disabled={disabled} />,
}));

jest.mock("@components/FormElements/GooglePlacesAutocomplete", () => ({
  getComponentValue: jest.fn(),
}));

type TabProps = Partial<React.ComponentProps<typeof BasicInfoTab>>;

const Harness = (props: TabProps) => {
  const form = useForm<PropertyFormValues>({
    initialValues: {
      name: "Maple Court",
      address: { fullAddress: "12 Maple St" },
    } as PropertyFormValues,
  });
  return (
    <BasicInfoTab
      propertyForm={form}
      saveAddress={jest.fn()}
      propertyManagers={[]}
      propertyTypeOptions={[]}
      propertyStatusOptions={[]}
      handleOnChange={jest.fn()}
      {...props}
    />
  );
};

const asRole = (isManagerOrAbove: boolean) =>
  ({ isManagerOrAbove, isAdmin: false }) as TabProps["permission"];

describe("BasicInfoTab address", () => {
  it("lets a manager change the address of a property with no leases", () => {
    render(<Harness permission={asRole(true)} isEditing />);

    expect(screen.getByTestId("address")).not.toBeDisabled();
    expect(
      screen.getByText("Pick the address from the suggestions as you type.")
    ).toBeInTheDocument();
  });

  it("lets staff propose a new address and says a manager approves it", () => {
    render(<Harness permission={asRole(false)} isEditing />);

    expect(screen.getByTestId("address")).not.toBeDisabled();
    expect(
      screen.getByText("Address changes are sent to a manager for approval.")
    ).toBeInTheDocument();
  });

  it("locks the address for everyone once the property has had a lease", () => {
    render(<Harness permission={asRole(true)} isEditing hasLeaseHistory />);

    expect(screen.getByTestId("address")).toBeDisabled();
    expect(
      screen.getByText(
        "The address can't change once the property has had a lease."
      )
    ).toBeInTheDocument();
  });

  it("lets staff enter the address when creating a property", () => {
    render(<Harness permission={asRole(false)} />);

    expect(screen.getByTestId("address")).not.toBeDisabled();
    expect(
      screen.getByText("Pick the address from the suggestions as you type.")
    ).toBeInTheDocument();
  });
});

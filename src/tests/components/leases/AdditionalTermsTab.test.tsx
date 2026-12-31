import React from "react";
import { useForm } from "@mantine/form";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  defaultLeaseFormValues,
  LeaseFormValues,
} from "@interfaces/lease.interface";
import { AdditionalTermsTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/AdditionalTermsTab";

const mockPromptUpgrade = jest.fn();
const mockFeatureAccess = {
  included: true,
  locked: false,
  visible: true,
  promptUpgrade: mockPromptUpgrade,
};
jest.mock("@hooks/useFeatureAccess", () => ({
  useFeatureAccess: () => mockFeatureAccess,
}));

let formValues: LeaseFormValues;

const Harness = ({ types }: { types?: string[] }) => {
  const leaseForm = useForm<LeaseFormValues>({
    initialValues: {
      ...defaultLeaseFormValues,
      petPolicy: { ...defaultLeaseFormValues.petPolicy, allowed: true, types },
    },
  });
  formValues = leaseForm.values;
  return (
    <AdditionalTermsTab
      leaseForm={leaseForm}
      handleOnChange={jest.fn()}
      handleUtilityToggle={jest.fn()}
    />
  );
};

const petTypesInput = () => screen.getByPlaceholderText("e.g., Dogs, Cats");

describe("AdditionalTermsTab — allowed pet types", () => {
  it("stores what is typed as a list of pet types", () => {
    render(<Harness types={[]} />);

    fireEvent.change(petTypesInput(), { target: { value: "Dogs, Cats" } });

    expect(formValues.petPolicy?.types).toEqual(["Dogs", "Cats"]);
  });

  it("keeps a trailing comma in the box while leaving it out of the list", () => {
    render(<Harness types={[]} />);

    fireEvent.change(petTypesInput(), { target: { value: "Dogs, " } });

    expect(petTypesInput()).toHaveValue("Dogs, ");
    expect(formValues.petPolicy?.types).toEqual(["Dogs"]);
  });

  it("shows the pet types a saved lease already has", () => {
    render(<Harness types={["Birds", "Fish"]} />);

    expect(petTypesInput()).toHaveValue("Birds, Fish");
  });
});

describe("AdditionalTermsTab — inspection auto-scheduling", () => {
  const setAccess = (access: Partial<typeof mockFeatureAccess>) =>
    Object.assign(mockFeatureAccess, access);
  const moveInToggle = () =>
    document.getElementById("autoScheduleInspection.moveIn");

  afterEach(() => {
    setAccess({ included: true, locked: false, visible: true });
    mockPromptUpgrade.mockClear();
  });

  it("shows the toggles when the plan includes inspections", () => {
    render(<Harness types={[]} />);

    expect(moveInToggle()).toBeInTheDocument();
    expect(moveInToggle()).not.toHaveClass("disabled");
  });

  it("hides the toggles from non-admins when the plan lacks inspections", () => {
    setAccess({ included: false, locked: false, visible: false });
    render(<Harness types={[]} />);

    expect(moveInToggle()).not.toBeInTheDocument();
  });

  it("locks the toggles for admins and offers the upgrade", () => {
    setAccess({ included: false, locked: true, visible: true });
    render(<Harness types={[]} />);

    expect(moveInToggle()).toHaveClass("disabled");
    expect(moveInToggle()).not.toHaveClass("toggled");
    fireEvent.click(document.querySelector("button.upgrade-hint")!);
    expect(mockPromptUpgrade).toHaveBeenCalled();
  });
});

import React from "react";
import { useForm } from "@mantine/form";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  defaultLeaseFormValues,
  LeaseFormValues,
} from "@interfaces/lease.interface";
import { AdditionalTermsTab } from "@app/(protectedRoutes)/leases/[cuid]/components/tabs/AdditionalTermsTab";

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

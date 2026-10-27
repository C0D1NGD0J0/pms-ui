import React from "react";
import "@testing-library/jest-dom";
import { getFormIssues } from "@utils/formIssues";
import { FormIssuesSummary } from "@components/FormIssuesSummary";
import { fireEvent, render, screen } from "@testing-library/react";

describe("FormIssuesSummary", () => {
  it("lists each section with its problem and opens the section on click", () => {
    const onGoToSection = jest.fn();
    render(
      <FormIssuesSummary
        action="create this lease"
        issues={[
          {
            sectionId: "lease-terms",
            label: "Lease Terms",
            message: "Fixed-term leases require at least 90 days",
          },
          { sectionId: null, label: "Signature Settings", message: "Required" },
        ]}
        onGoToSection={onGoToSection}
      />
    );

    expect(
      screen.getByText(
        "2 items need attention before you can create this lease"
      )
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lease Terms" }));
    expect(onGoToSection).toHaveBeenCalledWith("lease-terms");
    expect(
      screen.queryByRole("button", { name: "Signature Settings" })
    ).not.toBeInTheDocument();
  });

  it("renders nothing when nothing is missing", () => {
    const { container } = render(<FormIssuesSummary issues={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("getFormIssues", () => {
  const sections = [
    { id: "basic", label: "Basic Info", fields: ["name", "address"] },
    { id: "financial", label: "Financial", fields: ["fees.rentAmount"] },
  ];

  it("keeps the first message per section, in section order", () => {
    expect(
      getFormIssues(
        {
          "fees.rentAmount": "Rent must be positive",
          name: "Name is required",
          "address.city": "City is required",
        },
        sections
      )
    ).toEqual([
      { sectionId: "basic", label: "Basic Info", message: "Name is required" },
      {
        sectionId: "financial",
        label: "Financial",
        message: "Rent must be positive",
      },
    ]);
  });

  it("lists errors outside every section under a fallback label", () => {
    expect(getFormIssues({ notes: "Too long" }, sections)).toEqual([
      { sectionId: null, label: "Other details", message: "Too long" },
    ]);
  });

  it("returns nothing for a valid form", () => {
    expect(getFormIssues({}, sections)).toEqual([]);
  });
});

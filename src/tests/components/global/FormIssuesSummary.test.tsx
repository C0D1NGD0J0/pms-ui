import React from "react";
import "@testing-library/jest-dom";
import { getFormIssues } from "@utils/formIssues";
import { FormIssuesSummary } from "@components/FormIssuesSummary";
import { fireEvent, render, screen } from "@testing-library/react";

describe("FormIssuesSummary", () => {
  const leaseIssues = [
    {
      sectionId: "lease-terms",
      label: "Lease Terms",
      message: "Fixed-term leases require at least 90 days",
    },
    { sectionId: null, label: "Signature Settings", message: "Required" },
  ];

  const renderPopover = (issues = leaseIssues, onGoToSection = jest.fn()) =>
    render(
      <FormIssuesSummary
        action="create this lease"
        issues={issues}
        onGoToSection={onGoToSection}
      >
        <button type="button">Create New Lease</button>
      </FormIssuesSummary>
    );

  it("stays hidden while there's nothing to show, leaving just the button", () => {
    renderPopover([]);

    expect(screen.getByText("Create New Lease")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens above the button, listing each section and opening it on click", () => {
    const onGoToSection = jest.fn();
    renderPopover(leaseIssues, onGoToSection);

    expect(
      screen.getByRole("dialog", {
        name: "Still needed before you can create this lease",
      })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lease Terms" }));
    expect(onGoToSection).toHaveBeenCalledWith("lease-terms");
    // A section the user can't open is named without a link
    expect(
      screen.queryByRole("button", { name: "Signature Settings" })
    ).not.toBeInTheDocument();
  });

  it("closes on click-away and Escape, and reopens when the problems change", () => {
    const { rerender } = renderPopover();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(
      <FormIssuesSummary action="create this lease" issues={[leaseIssues[0]]}>
        <button type="button">Create New Lease</button>
      </FormIssuesSummary>
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can be dismissed with its close button", () => {
    renderPopover();

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders in place when inline", () => {
    render(
      <FormIssuesSummary inline action="save this unit" issues={leaseIssues} />
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Still needed before you can save this unit"
    );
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

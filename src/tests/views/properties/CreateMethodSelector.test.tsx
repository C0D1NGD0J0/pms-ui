import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { CreateMethodSelector } from "@app/(protectedRoutes)/properties/[cuid]/components/CreateMethodSelector";

describe("CreateMethodSelector", () => {
  const buildProps = (overrides = {}) => ({
    onSelectCsv: jest.fn(),
    onSelectManual: jest.fn(),
    ...overrides,
  });

  it("renders both the CSV import and manual options", () => {
    render(<CreateMethodSelector {...buildProps()} />);

    expect(
      screen.getByText("How would you like to add properties?")
    ).toBeInTheDocument();
    expect(screen.getByText("Import from a spreadsheet")).toBeInTheDocument();
    expect(
      screen.getByText("Add a single property manually")
    ).toBeInTheDocument();
    expect(screen.getByText("Recommended")).toBeInTheDocument();
  });

  it("calls onSelectCsv when the import option is clicked", () => {
    const props = buildProps();
    render(<CreateMethodSelector {...props} />);

    fireEvent.click(screen.getByText("Import from a spreadsheet"));

    expect(props.onSelectCsv).toHaveBeenCalledTimes(1);
    expect(props.onSelectManual).not.toHaveBeenCalled();
  });

  it("calls onSelectManual when the manual option is clicked", () => {
    const props = buildProps();
    render(<CreateMethodSelector {...props} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Add a single property manually" })
    );

    expect(props.onSelectManual).toHaveBeenCalledTimes(1);
    expect(props.onSelectCsv).not.toHaveBeenCalled();
  });

  it("does not fire onSelectCsv when the import option is disabled", () => {
    const props = buildProps({ csvDisabled: true });
    render(<CreateMethodSelector {...props} />);

    fireEvent.click(screen.getByText("Import from a spreadsheet"));

    expect(props.onSelectCsv).not.toHaveBeenCalled();
  });
});

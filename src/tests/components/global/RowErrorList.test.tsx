import React from "react";
import { render, screen } from "@testing-library/react";
import { RowErrorList } from "@components/RowErrorList";

describe("RowErrorList", () => {
  it("renders a flat list of string errors", () => {
    render(<RowErrorList errors={["Something broke", "Another issue"]} />);

    expect(screen.getByText("Errors (2):")).toBeInTheDocument();
    expect(screen.getByText("Something broke")).toBeInTheDocument();
    expect(screen.getByText("Another issue")).toBeInTheDocument();
  });

  it("renders row-and-field errors when isJobError is true", () => {
    render(
      <RowErrorList
        isJobError
        errors={[
          {
            rowNumber: 3,
            errors: [{ field: "address", error: "Invalid address" }],
          },
        ]}
      />
    );

    expect(screen.getByText("Row 3:")).toBeInTheDocument();
    expect(screen.getByText("address:")).toBeInTheDocument();
    expect(screen.getByText("Invalid address")).toBeInTheDocument();
  });

  it("falls back to a plain message when a job error has no field errors", () => {
    render(
      <RowErrorList
        isJobError
        errors={[{ rowNumber: 5, error: "Row failed" }]}
      />
    );

    expect(screen.getByText("Row 5:")).toBeInTheDocument();
    expect(screen.getByText("Row failed")).toBeInTheDocument();
  });

  it("uses errorCount over errors.length when provided", () => {
    render(<RowErrorList errors={["one"]} errorCount={7} />);
    expect(screen.getByText("Errors (7):")).toBeInTheDocument();
  });

  it("omits the row label for errors not tied to a file row (row 0)", () => {
    render(
      <RowErrorList
        isJobError
        errors={[
          {
            rowNumber: 0,
            errors: [{ field: "property", error: '"AB": name too short' }],
          },
        ]}
      />
    );

    expect(screen.queryByText("Row 0:")).not.toBeInTheDocument();
    expect(screen.getByText('"AB": name too short')).toBeInTheDocument();
  });
});

import React from "react";
import { render, screen } from "@testing-library/react";
import { PropertiesTab } from "@components/UserDetail/PropertiesTab";

const baseProperty = {
  location: "Toronto, ON",
  units: 4,
  occupancy: "95%",
  since: "Jan 2026",
};

describe("PropertiesTab", () => {
  it("links each property by its pid", () => {
    render(
      <PropertiesTab
        userType="employee"
        cuid="CUID00000001"
        properties={[
          {
            ...baseProperty,
            id: "PID000000001",
            pid: "PID000000001",
            name: "Oak",
          },
        ]}
      />
    );

    expect(screen.getByTitle("View property")).toHaveAttribute(
      "href",
      "/properties/CUID00000001/PID000000001"
    );
  });

  it("does not build a property link from the row id when the pid is missing", () => {
    render(
      <PropertiesTab
        userType="employee"
        cuid="CUID00000001"
        properties={[
          { ...baseProperty, id: "665f1c2b9a1e4b0012345678", name: "Legacy" },
        ]}
      />
    );

    expect(screen.getByText("Legacy")).toBeInTheDocument();
    expect(screen.queryByTitle("View property")).not.toBeInTheDocument();
  });
});

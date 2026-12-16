import React from "react";
import "@testing-library/jest-dom";
import { FeatureGate } from "@src/hocs/withFeature";
import { render, screen } from "@testing-library/react";

let mockHasFeature = false;
let mockIsAdmin = false;
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({
    hasFeature: () => mockHasFeature,
    isLoading: false,
  }),
}));
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({ isAdmin: mockIsAdmin }),
}));
jest.mock("@components/UpgradeRequired/UpgradeRequired", () => ({
  UpgradeRequired: ({ title }: { title: string }) => <div>{title}</div>,
}));

const renderGate = () =>
  render(
    <FeatureGate feature="inspectionService">
      <div>Inspections page</div>
    </FeatureGate>
  );

describe("FeatureGate", () => {
  beforeEach(() => {
    mockHasFeature = false;
    mockIsAdmin = false;
  });

  it("shows the page when the plan includes the feature", () => {
    mockHasFeature = true;
    renderGate();

    expect(screen.getByText("Inspections page")).toBeInTheDocument();
  });

  it("shows admins the upgrade page, since they can upgrade", () => {
    mockIsAdmin = true;
    renderGate();

    expect(
      screen.getByText("Inspections requires an upgrade")
    ).toBeInTheDocument();
    expect(screen.queryByText("Inspections page")).not.toBeInTheDocument();
  });

  it("shows everyone else a plain message with no upsell", () => {
    renderGate();

    expect(screen.getByText("Not available on your plan")).toBeInTheDocument();
    expect(
      screen.queryByText("Inspections requires an upgrade")
    ).not.toBeInTheDocument();
  });
});

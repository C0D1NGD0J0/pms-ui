import React from "react";
import { render, screen } from "@testing-library/react";
import { VendorServiceRequestsView } from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/service-requests/view";

let mockHasVendorManagement = true;
let mockEntitlementsLoading = false;
jest.mock("@hooks/contexts", () => ({
  useEntitlements: () => ({
    hasFeature: () => mockHasVendorManagement,
    entitlementsLoading: mockEntitlementsLoading,
  }),
}));

const renderList = () =>
  render(
    <VendorServiceRequestsView
      cuid="cuid-1"
      uid="uid-1"
      isLoading={false}
      requests={[]}
      stats={{ assigned: 0, inProgress: 0, invoicePending: 0, completed: 0 }}
      statusFilter=""
      searchQuery=""
      hasActiveFilters={false}
      setStatusFilter={jest.fn()}
      setSearchQuery={jest.fn()}
      clearFilters={jest.fn()}
    />
  );

const banner = () =>
  screen.queryByText("Vendor management is no longer included");

afterEach(() => {
  mockHasVendorManagement = true;
  mockEntitlementsLoading = false;
});

describe("Vendor service requests — plan without vendor management", () => {
  it("shows no banner while the PM's plan includes vendor management", () => {
    renderList();
    expect(banner()).toBeNull();
  });

  it("explains the read-only portal when the plan lacks it", () => {
    mockHasVendorManagement = false;
    renderList();
    expect(banner()).toBeInTheDocument();
  });

  it("waits for the plan to load before showing the banner", () => {
    mockHasVendorManagement = false;
    mockEntitlementsLoading = true;
    renderList();
    expect(banner()).toBeNull();
  });
});

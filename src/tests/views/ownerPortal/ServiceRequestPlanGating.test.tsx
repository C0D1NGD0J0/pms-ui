import React from "react";
import { render, screen } from "@testing-library/react";
import type { OwnedUnit } from "@interfaces/facility.interface";
import { TenantDashboardView } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/dashboard/view";
import { TenantLeaseDetailView } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/lease/[luid]/view";
import { OwnerDashboardView } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/dashboard/view/OwnerDashboardView";

// Portal users can't upgrade: a feature missing from the plan is hidden, never locked

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ user: { uid: "U1", client: { tenantFeatures: {} } } }),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({ isPendingDeactivation: false }),
}));

const mockServiceRequestsIncluded = jest.fn(() => true);
jest.mock("@hooks/useFeatureAccess", () => ({
  useFeatureAccess: () => ({
    included: mockServiceRequestsIncluded(),
    locked: false,
    visible: mockServiceRequestsIncluded(),
    promptUpgrade: jest.fn(),
  }),
}));

const unit = {
  puid: "UNIT1",
  unitNumber: "5",
  property: { pid: "P1", name: "Sunrise", address: "", manager: null },
  facility: { enabled: true, currency: "NGN", items: [] },
} as unknown as OwnedUnit;

const renderOwnerDashboard = () =>
  render(
    <OwnerDashboardView
      unitOptions={[]}
      account={undefined}
      nextBill={undefined}
      recentEntries={[]}
      changeUnit={jest.fn()}
      unit={unit}
      selectedPuid="UNIT1"
      isLoading={false}
      cuid="C1"
      uid="U1"
    />
  );

const renderLeaseError = () =>
  render(
    <TenantLeaseDetailView
      {...({
        cuid: "C1",
        uid: "U1",
        isLoading: false,
        isError: true,
        lease: null,
      } as unknown as React.ComponentProps<typeof TenantLeaseDetailView>)}
    />
  );

const renderTenantDashboard = (hasServiceRequests: boolean) =>
  render(
    <TenantDashboardView
      {...({
        isLoading: false,
        firstName: "Ada",
        cuid: "C1",
        uid: "U1",
        activeLease: undefined,
        mostRecentExpiredLease: undefined,
        totalMonthlyRent: 0,
        financialSummary: null,
        firstActionablePayment: null,
        paymentMethod: null,
        confirmPayment: null,
        setConfirmPayment: jest.fn(),
        actionablePaymentBannerType: "warning",
        showUpcomingBanner: false,
        nextDueDate: null,
        metrics: { totalMaintenanceRequests: 2 },
        vacateRequest: null,
        renewalRequest: null,
        autoRenew: false,
        renewalTermMonths: null,
        facilityStatus: null,
        hasServiceRequests,
        hasInspections: true,
      } as unknown as React.ComponentProps<typeof TenantDashboardView>)}
    />
  );

describe("service request entry points in the portals", () => {
  beforeEach(() => mockServiceRequestsIncluded.mockReturnValue(true));

  it("shows owners 'Report issue' when the plan has service requests", () => {
    renderOwnerDashboard();
    expect(screen.getByText("reportIssue")).toBeInTheDocument();
  });

  it("hides owners' 'Report issue' when the plan lacks service requests", () => {
    mockServiceRequestsIncluded.mockReturnValue(false);
    renderOwnerDashboard();
    expect(screen.queryByText("reportIssue")).not.toBeInTheDocument();
  });

  it("shows tenants the lease page's Service Request button", () => {
    renderLeaseError();
    expect(screen.getByText(/Service Request/)).toBeInTheDocument();
  });

  it("hides the lease page's Service Request button when the plan lacks it", () => {
    mockServiceRequestsIncluded.mockReturnValue(false);
    renderLeaseError();
    expect(screen.queryByText(/Service Request/)).not.toBeInTheDocument();
    expect(screen.getByText(/Back to Leases/)).toBeInTheDocument();
  });

  it("shows tenants the maintenance requests stat when the plan has it", () => {
    renderTenantDashboard(true);
    expect(screen.getByText("maintenanceRequests")).toBeInTheDocument();
  });

  it("hides the maintenance requests stat when the plan lacks it", () => {
    renderTenantDashboard(false);
    expect(screen.queryByText("maintenanceRequests")).not.toBeInTheDocument();
  });
});

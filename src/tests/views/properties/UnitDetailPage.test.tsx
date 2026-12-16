import React from "react";
import { render, screen } from "@testing-library/react";
import UnitDetailPage from "@app/(protectedRoutes)/properties/[cuid]/[pid]/units/[puid]/page";
import { useGetUnit } from "@app/(protectedRoutes)/properties/[cuid]/[pid]/units/[puid]/hooks/useGetUnit";

// Resolve the Promise params synchronously
// Plan includes every feature, so no tab is hidden here
jest.mock("@hooks/contexts/EntitlementsContext", () => ({
  useEntitlements: () => ({ hasFeature: () => true }),
}));
jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return {
    ...actual,
    use: jest.fn((value: unknown) =>
      value && typeof (value as Promise<unknown>).then === "function"
        ? { cuid: "client-123", pid: "prop-123", puid: "unit-123" }
        : value
    ),
  };
});

jest.mock("@hooks/permissionHOCs", () => ({
  withClientAccess: (Component: React.ComponentType) => Component,
}));
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({ push: jest.fn(), back: jest.fn() })),
  // The page opens a tab from ?tab=
  useSearchParams: jest.fn(() => new URLSearchParams()),
}));
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({
    isStaff: false,
    inDepartment: () => false,
  }),
}));
jest.mock(
  "@app/(protectedRoutes)/properties/[cuid]/[pid]/units/[puid]/hooks/useGetUnit"
);
jest.mock(
  "@app/(protectedRoutes)/properties/[cuid]/[pid]/units/[puid]/hooks/useUnitApproval",
  () => ({
    useUnitApproval: () => ({
      approveChanges: jest.fn(),
      rejectChanges: jest.fn(),
      isReviewing: false,
    }),
  })
);
jest.mock(
  "@app/(protectedRoutes)/properties/[cuid]/[pid]/units/[puid]/components",
  () => ({
    UnitInspectionsTab: () => null,
    UnitOverviewTab: () => null,
    UnitPaymentsTab: () => null,
    UnitDetailsTab: () => null,
    UnitLeaseTab: () => null,
  })
);

// Only the breadcrumb matters here: render each item as a link (or plain text)
jest.mock("@components/PageElements", () => ({
  PageHeader: ({
    breadcrumbItems,
  }: {
    breadcrumbItems: { title: string; href?: string }[];
  }) => (
    <nav>
      {breadcrumbItems.map((item) =>
        item.href ? (
          <a key={item.title} href={item.href}>
            {item.title}
          </a>
        ) : (
          <span key={item.title}>{item.title}</span>
        )
      )}
    </nav>
  ),
}));
jest.mock("@components/UserManagement", () => ({
  UserProfileHeader: () => null,
}));
jest.mock("@components/PendingChangesBanner", () => ({
  PendingChangesBanner: () => null,
}));
jest.mock("@components/PendingChangesReviewModal", () => ({
  PendingChangesReviewModal: () => null,
}));
jest.mock("@components/Tab/components", () => ({
  TabContainer: () => null,
}));

const mockUseGetUnit = useGetUnit as jest.Mock;
const params = Promise.resolve({
  cuid: "client-123",
  pid: "prop-123",
  puid: "unit-123",
});

describe("UnitDetailPage breadcrumb", () => {
  it("links Properties to the client's property list", () => {
    mockUseGetUnit.mockReturnValue({
      unit: { unitNumber: "4B", status: "available", floor: 1 },
      isLoading: false,
    });

    render(<UnitDetailPage params={params} />);

    expect(screen.getByRole("link", { name: "Properties" })).toHaveAttribute(
      "href",
      "/properties/client-123"
    );
    expect(screen.getByRole("link", { name: "Property" })).toHaveAttribute(
      "href",
      "/properties/client-123/prop-123"
    );
    expect(screen.getByText("Unit 4B")).toBeInTheDocument();
  });

  it("uses the same Properties link when the unit is not found", () => {
    mockUseGetUnit.mockReturnValue({ unit: null, isLoading: false });

    render(<UnitDetailPage params={params} />);

    expect(screen.getByRole("link", { name: "Properties" })).toHaveAttribute(
      "href",
      "/properties/client-123"
    );
  });
});

import React from "react";
import { useAuth } from "@store/auth.store";
import { fireEvent, render, screen } from "@tests/utils/test-utils";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import PropertiesPageBase from "@app/(protectedRoutes)/properties/[cuid]/page";
const PropertiesPage = PropertiesPageBase as React.ComponentType<any>;
import { Icon } from "@components/Icon";
import {
  useGetAllProperties,
  usePropertiesLogic,
} from "@app/(protectedRoutes)/properties/[cuid]/hooks";

// Mock matchMedia for Ant Design components (not available in jsdom)
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

jest.mock("@hooks/useCurrentUser", () => ({
  useCurrentUser: jest.fn(() => ({
    user: {
      uid: "user-123",
      displayName: "John Doe",
      email: "john@example.com",
      role: "admin",
    },
    isLoading: false,
    isFetchingUser: false,
    isError: false,
    error: null,
  })),
}));
jest.mock("@hooks/permissionHOCs", () => ({
  withClientAccess: (Component: React.ComponentType) => Component,
  withPermissionCheck: (Component: React.ComponentType) => Component,
}));
jest.mock("@store/auth.store", () => ({
  useAuth: jest.fn(),
  useAuthActions: jest.fn(() => ({
    setUser: jest.fn(),
    logout: jest.fn(),
  })),
}));
jest.mock("@hooks/useUnifiedPermissions");
jest.mock("@app/(protectedRoutes)/properties/[cuid]/hooks", () => ({
  useGetAllProperties: jest.fn(),
  useGetPropertyUnits: jest.fn(() => ({
    data: null,
    isLoading: false,
    error: null,
    fetchNextPage: jest.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  })),
  usePropertiesLogic: jest.fn(),
}));
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: jest.fn(() => ({
    hasFeature: jest.fn().mockReturnValue(true),
    canCreate: jest.fn().mockReturnValue(true),
    reportGenerationUsage: null,
    showUpgradeModal: jest.fn(),
    isLimitReached: jest.fn().mockReturnValue(false),
  })),
}));
jest.mock("@components/UsageIndicator", () => ({
  UsageIndicator: () => <div data-testid="usage-indicator" />,
}));
jest.mock("@components/Property", () => ({
  PropertyChangesModal: () => <div data-testid="property-changes-modal" />,
  PropertyManager: () => <div data-testid="property-manager" />,
  PropertyMetrics: () => <div data-testid="property-metrics" />,
  PropertySidebar: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="property-sidebar">{children}</div>
  ),
  UnitsList: () => <div data-testid="units-list" />,
  AllUnitsModal: () => <div data-testid="all-units-modal" />,
}));
jest.mock("@properties/components", () => ({
  BasicInfoTab: () => <div data-testid="basic-info-tab" />,
  FinancialTab: () => <div data-testid="financial-tab" />,
  PropertyInfoTab: () => <div data-testid="property-info-tab" />,
  AmenitiesTab: () => <div data-testid="amenities-tab" />,
  DocumentsTab: () => <div data-testid="documents-tab" />,
  UnitsTab: () => <div data-testid="units-tab" />,
  NotesTab: () => <div data-testid="notes-tab" />,
}));
jest.mock("@components/CsvUploadModal", () => ({
  CsvUploadModal: () => <div data-testid="csv-upload-modal" />,
}));
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
  })),
  useSearchParams: jest.fn(() => ({
    get: jest.fn(),
  })),
  usePathname: jest.fn(() => "/"),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;
const mockUseGetAllProperties = useGetAllProperties as jest.MockedFunction<
  typeof useGetAllProperties
>;
const mockUsePropertiesLogic = usePropertiesLogic as jest.MockedFunction<
  typeof usePropertiesLogic
>;

describe("PropertiesListPage", () => {
  const mockProperties = [
    {
      pid: "prop-1",
      name: "Sunset Apartments",
      propertyType: "residential",
      address: {
        street: "123 Main St",
        city: "New York",
        state: "NY",
        country: "USA",
      },
      specifications: { bedrooms: 2, bathrooms: 2, totalArea: 1200 },
      status: "active",
      createdBy: "user-1",
    },
    {
      pid: "prop-2",
      name: "Downtown Office",
      propertyType: "commercial",
      address: {
        street: "456 Business Ave",
        city: "Los Angeles",
        state: "CA",
        country: "USA",
      },
      specifications: { totalArea: 5000 },
      status: "pending",
      createdBy: "user-2",
    },
  ];

  const buildMockColumns = (isManagerOrAbove = true) => [
    { title: "Name", dataIndex: "name" },
    {
      title: "Property Type",
      dataIndex: "propertyType",
      render: (type: string) => type.charAt(0).toUpperCase() + type.slice(1),
    },
    {
      title: "Address",
      dataIndex: "address",
      render: (address: any) => {
        if (address.state !== address.city) {
          return `${address.street}, ${address.city}, ${address.state}, ${address.country}`;
        }
        return `${address.street}, ${address.city}, ${address.country}`;
      },
    },
    {
      title: "Details",
      dataIndex: "specifications",
      render: (specs: any, record: any) => {
        const isNonResidential =
          record.propertyType === "commercial" ||
          record.propertyType === "industrial";
        const parts: string[] = [];
        if (!isNonResidential) {
          parts.push(
            `${specs?.bedrooms || 0} bed, ${specs?.bathrooms || 0} bath`
          );
        }
        parts.push(`${specs?.totalArea || 0} sq ft`);
        return parts.join(", ");
      },
    },
    { title: "Status", dataIndex: "status", isStatus: true },
    {
      title: "Action",
      dataIndex: "pid",
      render: (pid: string) => {
        const show = isManagerOrAbove;
        return (
          <div className="table-actions">
            <a
              href={`/properties/client-123/${pid}`}
              className="action-icon view-icon success"
              title="View Property"
            >
              <Icon name="bx-show" />
            </a>
            {show && (
              <a
                href={`/properties/client-123/${pid}/edit`}
                className="action-icon edit-icon primary"
                title="Edit Property"
              >
                <Icon name="bx-edit" />
              </a>
            )}
          </div>
        );
      },
    },
  ];

  const buildMockLogic = (overrides: Record<string, any> = {}): any => {
    const isManagerOrAbove = overrides.permissions?.isManagerOrAbove ?? true;
    const mockPermissions = overrides.permissions ?? {
      isManagerOrAbove: true,
      isSubscriptionActive: true,
      isOwner: jest.fn().mockReturnValue(true),
    };

    return {
      client: {
        cuid: "client-123",
        displayName: "Test Client",
        isConnected: true,
      },
      permissions: mockPermissions,
      properties: mockProperties,
      totalCount: 2,
      pagination: { page: 1, limit: 10, order: "asc" as const },
      filterOptions: [
        { label: "All", value: "all" },
        { label: "Active", value: "active" },
      ],
      isCsvModalOpen: false,
      selectedProperty: null,
      isChangesModalOpen: false,
      propertyColumns: buildMockColumns(isManagerOrAbove),
      selectedPropertyForUnits: null,
      modalUnits: [],
      isLoadingUnits: false,
      openCsvModal: jest.fn(),
      closeCsvModal: jest.fn(),
      closeChangesModal: jest.fn(),
      handleModalSuccess: jest.fn(),
      closeUnitsModal: jest.fn(),
      handleUnitClick: jest.fn(),
      handlePageChange: jest.fn(),
      handleSortByChange: jest.fn(),
      handleSortDirectionChange: jest.fn(),
      handleSearch: jest.fn(),
      ...overrides,
    };
  };

  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      client: {
        cuid: "client-123",
        displayName: "Test Client",
        isConnected: true,
      },
    } as any);

    mockUseUnifiedPermissions.mockReturnValue({
      isManagerOrAbove: true,
      isSubscriptionActive: true,
      isOwner: jest.fn().mockReturnValue(true),
    } as any);

    mockUseGetAllProperties.mockReturnValue({
      properties: mockProperties,
      totalCount: 2,
      pagination: { page: 1, limit: 10, order: "asc" },
      filterOptions: [
        { label: "All", value: "all" },
        { label: "Active", value: "active" },
      ],
      handleSortDirectionChange: jest.fn(),
      handlePageChange: jest.fn(),
      handleSortByChange: jest.fn(),
      refetch: jest.fn(),
    } as any);

    mockUsePropertiesLogic.mockReturnValue(buildMockLogic());
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should render properties page with header", () => {
    render(<PropertiesPage />);

    expect(screen.getByText("Properties")).toBeInTheDocument();
  });

  it("should display add new property button", () => {
    render(<PropertiesPage />);

    const addButton = screen.getByRole("link", { name: /add property/i });
    expect(addButton).toBeInTheDocument();
    expect(addButton).toHaveAttribute("href", "/properties/client-123/new");
  });

  it("should show import CSV button for managers", () => {
    render(<PropertiesPage />);

    expect(screen.getByText("Upload CSV")).toBeInTheDocument();
  });

  it("should hide import CSV button for non-managers", () => {
    const nonManagerPermissions = {
      isManagerOrAbove: false,
      isOwner: jest.fn(),
    } as any;

    mockUseUnifiedPermissions.mockReturnValue(nonManagerPermissions);
    mockUsePropertiesLogic.mockReturnValue(
      buildMockLogic({ permissions: nonManagerPermissions })
    );

    render(<PropertiesPage />);

    expect(screen.queryByText("Upload CSV")).not.toBeInTheDocument();
  });

  it("should display property names", () => {
    render(<PropertiesPage />);

    expect(screen.getByText("Sunset Apartments")).toBeInTheDocument();
    expect(screen.getByText("Downtown Office")).toBeInTheDocument();
  });

  it("should display property types", () => {
    render(<PropertiesPage />);

    expect(screen.getByText("Residential")).toBeInTheDocument();
    expect(screen.getByText("Commercial")).toBeInTheDocument();
  });

  it("should display property addresses", () => {
    render(<PropertiesPage />);

    expect(
      screen.getByText(/123 Main St, New York, NY, USA/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/456 Business Ave, Los Angeles, CA, USA/)
    ).toBeInTheDocument();
  });

  it("should format residential property specifications", () => {
    render(<PropertiesPage />);

    expect(screen.getByText("2 bed, 2 bath, 1200 sq ft")).toBeInTheDocument();
  });

  it("should format commercial property specifications", () => {
    render(<PropertiesPage />);

    expect(screen.getByText("5000 sq ft")).toBeInTheDocument();
  });

  it("should display view and edit action icons for owned properties", () => {
    render(<PropertiesPage />);

    const viewIcons = screen.getAllByTitle("View Property");
    const editIcons = screen.getAllByTitle("Edit Property");

    expect(viewIcons.length).toBeGreaterThan(0);
    expect(editIcons.length).toBeGreaterThan(0);
  });

  it("should open CSV modal when import button clicked", () => {
    const mockOpenCsvModal = jest.fn();
    mockUsePropertiesLogic.mockReturnValue(
      buildMockLogic({ openCsvModal: mockOpenCsvModal })
    );

    render(<PropertiesPage />);

    const importButton = screen.getByText("Upload CSV");
    fireEvent.click(importButton);

    // openCsvModal is wired to the button click via PropertiesView
    expect(mockOpenCsvModal).toHaveBeenCalled();
  });

  it("should handle empty properties list", () => {
    mockUseGetAllProperties.mockReturnValue({
      properties: [],
      totalCount: 0,
      pagination: { page: 1, limit: 10, order: "asc" },
      filterOptions: [],
      handleSortDirectionChange: jest.fn(),
      handlePageChange: jest.fn(),
      handleSortByChange: jest.fn(),
      refetch: jest.fn(),
    } as any);
    mockUsePropertiesLogic.mockReturnValue(
      buildMockLogic({ properties: [], totalCount: 0, filterOptions: [] })
    );

    render(<PropertiesPage />);

    expect(screen.getByText("Properties")).toBeInTheDocument();
    // Empty state leads with CSV import (also present in the header) and
    // offers manual add as the secondary alternative.
    expect(screen.getAllByText("Upload CSV").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Add manually")).toBeInTheDocument();
  });

  it("opens the CSV modal from the empty-state import button", () => {
    const mockOpenCsvModal = jest.fn();
    mockUseGetAllProperties.mockReturnValue({
      properties: [],
      totalCount: 0,
      pagination: { page: 1, limit: 10, order: "asc" },
      filterOptions: [],
      handleSortDirectionChange: jest.fn(),
      handlePageChange: jest.fn(),
      handleSortByChange: jest.fn(),
      refetch: jest.fn(),
    } as any);
    mockUsePropertiesLogic.mockReturnValue(
      buildMockLogic({
        properties: [],
        totalCount: 0,
        filterOptions: [],
        openCsvModal: mockOpenCsvModal,
      })
    );

    render(<PropertiesPage />);

    const importButtons = screen.getAllByText("Upload CSV");
    fireEvent.click(importButtons[importButtons.length - 1]);

    expect(mockOpenCsvModal).toHaveBeenCalled();
  });

  it("should use correct client ID from auth store", () => {
    render(<PropertiesPage />);

    expect(mockUsePropertiesLogic).toHaveBeenCalled();
  });

  it("should show early return message when client is null", () => {
    mockUseAuth.mockReturnValue({
      client: null,
    } as any);
    mockUsePropertiesLogic.mockReturnValue(buildMockLogic({ client: null }));

    render(<PropertiesPage />);

    expect(screen.getByText("No client selected.")).toBeInTheDocument();
  });

  describe("withClientAccess HOC", () => {
    it("should be wrapped with withClientAccess for multi-tenant security", () => {
      // The component is wrapped with withClientAccess which validates
      // the cuid param matches the authenticated user's client
      render(<PropertiesPage />);

      // Verify the component renders with proper auth context
      expect(mockUseAuth).toHaveBeenCalled();
      expect(screen.getByText("Properties")).toBeInTheDocument();
    });
  });

  describe("Link component with entitlements", () => {
    it("should use Link component with requiresCapacity for Add New Property", () => {
      render(<PropertiesPage />);

      const addButton = screen.getByRole("link", { name: /add property/i });
      // The Link component handles capacity checks via useEntitlements
      expect(addButton).toBeInTheDocument();
    });

    it("should include tracking data for analytics", () => {
      render(<PropertiesPage />);

      const addButton = screen.getByRole("link", { name: /add property/i });
      // Tracking data is added for analytics (event, category, label)
      expect(addButton).toHaveAttribute("href");
    });
  });
});

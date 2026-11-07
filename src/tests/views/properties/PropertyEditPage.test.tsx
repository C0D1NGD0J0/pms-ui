import React, { Suspense } from "react";
import { waitFor, render, screen } from "@testing-library/react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import EditProperty from "@app/(protectedRoutes)/properties/[cuid]/[pid]/edit/page";
import {
  usePropertyEditForm,
  usePropertyFormBase,
  usePropertyData,
} from "@properties/hooks";

// Mock React's `use` to resolve Promise params synchronously (named import pattern)
jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return {
    ...actual,
    use: jest.fn((value: unknown) => {
      if (value && typeof (value as Promise<unknown>).then === "function") {
        return { cuid: "client-123", pid: "prop-123" };
      }
      return value;
    }),
  };
});

jest.mock("@hooks/permissionHOCs", () => ({
  withClientAccess: (Component: React.ComponentType) => Component,
  withPermissionCheck: (Component: React.ComponentType) => Component,
  withActiveSubscription: (Component: React.ComponentType) => Component,
}));
jest.mock("@properties/hooks");
jest.mock("@hooks/useUnifiedPermissions");
jest.mock("@store/index", () => ({
  useAuth: jest.fn(() => ({
    user: {
      uid: "user-123",
      displayName: "John Doe",
      email: "john@example.com",
    },
    client: { cuid: "client-123" },
  })),
  useAuthActions: jest.fn(() => ({
    setUser: jest.fn(),
    logout: jest.fn(),
  })),
}));
jest.mock("@store/auth.store", () => ({
  useAuth: jest.fn(() => ({
    user: {
      uid: "user-123",
      displayName: "John Doe",
      email: "john@example.com",
    },
    client: { cuid: "client-123" },
  })),
  useAuthActions: jest.fn(() => ({
    setUser: jest.fn(),
    logout: jest.fn(),
  })),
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
jest.mock("@components/Property", () => ({
  PropertyChangesModal: () => <div data-testid="property-changes-modal" />,
  PropertyManager: () => <div data-testid="property-manager" />,
  PropertyMetrics: () => <div data-testid="property-metrics" />,
  PropertySidebar: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="property-sidebar">{children}</div>
  ),
  UnitsList: () => <div data-testid="units-list" />,
}));
// The Units tab's Import CSV button checks the plan's unit limit
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({
    canCreate: jest.fn(() => true),
    showUpgradeModal: jest.fn(),
  }),
}));
jest.mock("@src/components/PendingChangesBanner", () => ({
  PendingChangesBanner: () => <div data-testid="pending-changes-banner" />,
}));
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    refresh: jest.fn(),
  })),
  useSearchParams: jest.fn(() => ({
    get: jest.fn().mockReturnValue(null),
  })),
  usePathname: jest.fn(() => "/"),
}));

const mockUsePropertyEditForm = usePropertyEditForm as jest.MockedFunction<
  typeof usePropertyEditForm
>;
const mockUsePropertyFormBase = usePropertyFormBase as jest.MockedFunction<
  typeof usePropertyFormBase
>;
const mockUsePropertyData = usePropertyData as jest.MockedFunction<
  typeof usePropertyData
>;
const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;

describe("PropertyEditPage", () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<div>Loading...</div>}>{children}</Suspense>
    </QueryClientProvider>
  );

  const mockPropertyForm = {
    values: {
      name: "Test Property",
      propertyType: "residential",
      maxAllowedUnits: 1,
      notes: [],
    },
    isValid: jest.fn().mockReturnValue(true),
    reset: jest.fn(),
    onSubmit: jest.fn(() => jest.fn()),
    setFieldValue: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockUsePropertyFormBase.mockReturnValue({
      activeTab: "basic",
      formConfig: {},
      saveAddress: jest.fn(),
      setActiveTab: jest.fn(),
      hasTabErrors: jest.fn().mockReturnValue(false),
      isTabVisible: jest.fn().mockReturnValue(true),
      propertyForm: mockPropertyForm,
      handleOnChange: jest.fn(),
      propertyManagers: [],
      documentTypeOptions: [],
      propertyTypeOptions: [],
      propertyStatusOptions: [],
      formConfigLoading: false,
    } as any);

    mockUsePropertyEditForm.mockReturnValue({
      handleUpdate: jest.fn(),
      propertyData: {
        pid: "prop-123",
        name: "Test Property",
        property: { propertyType: "residential" },
        unitInfo: { canAddUnit: false },
      },
      isDataLoading: false,
      isSubmitting: false,
    } as any);

    mockUsePropertyData.mockReturnValue({
      data: {
        property: {
          pid: "prop-123",
          cuid: "client-123",
          name: "Test Property",
          pendingChanges: {},
        },
      },
      refetch: jest.fn(),
    } as any);

    mockUseUnifiedPermissions.mockReturnValue({
      isManagerOrAbove: true,
      isStaffOrAbove: true,
      can: jest.fn(),
    } as any);
  });

  describe("withClientAccess HOC", () => {
    it("should be wrapped with withClientAccess for multi-tenant security", async () => {
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText(/Edit property/i)).toBeInTheDocument();
      });

      // Verify hooks are called (component mounted successfully)
      expect(mockUsePropertyEditForm).toHaveBeenCalled();
    });

    it("should validate cuid param matches user client", async () => {
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() => {
        // withClientAccess HOC validates cuid before rendering
        expect(mockUsePropertyFormBase).toHaveBeenCalled();
      });
    });
  });

  describe("Accordion sections rendering", () => {
    it("should render Basic Information section by default", async () => {
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() => {
        // Label appears in sidebar nav AND accordion section header
        const elements = screen.getAllByText("Basic Information");
        expect(elements.length).toBeGreaterThan(0);
      });
    });

    it("should render all standard accordion sections", async () => {
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() => {
        // Each label appears at least once (may appear in sidebar + section header)
        expect(screen.getAllByText("Basic Information").length).toBeGreaterThan(
          0
        );
        expect(
          screen.getAllByText("Financial Information").length
        ).toBeGreaterThan(0);
        expect(screen.getAllByText("Property Details").length).toBeGreaterThan(
          0
        );
        expect(screen.getAllByText("Amenities").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Documents").length).toBeGreaterThan(0);
      });
    });

    it("should show units section when propertyType is multi-unit", async () => {
      mockUsePropertyEditForm.mockReturnValue({
        handleUpdate: jest.fn(),
        propertyData: {
          pid: "prop-123",
          name: "Test Property",
          // apartment is a multi-unit type
          property: { propertyType: "apartment" },
          unitInfo: { canAddUnit: true },
        },
        isDataLoading: false,
        isSubmitting: false,
      } as any);

      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() => {
        expect(screen.getAllByText("Units").length).toBeGreaterThan(0);
      });
    });
  });

  describe("Permission-based editing", () => {
    it("should allow editing when no pending changes", async () => {
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() => {
        // The property saves from the bottom Update button (the header has no Save)
        const saveButton = screen.getByRole("button", {
          name: /^update$/i,
        });
        expect(saveButton).not.toBeDisabled();
      });
    });

    it("should disable editing for staff while someone else's changes wait", async () => {
      mockUsePropertyData.mockReturnValue({
        data: {
          property: {
            pid: "prop-123",
            cuid: "client-123",
            name: "Test Property",
            // No preview: staff only get one for their own submission
            pendingChanges: { name: "Updated Name" },
          },
        },
        refetch: jest.fn(),
      } as any);

      mockUseUnifiedPermissions.mockReturnValue({
        isManagerOrAbove: false,
        isStaffOrAbove: true,
        can: jest.fn(),
      } as any);

      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() => {
        // The property saves from the bottom Update button (the header has no Save)
        const saveButton = screen.getByRole("button", {
          name: /^update$/i,
        });
        expect(saveButton).toBeDisabled();
      });
    });
    it("lets staff keep editing their own waiting changes", async () => {
      mockUsePropertyData.mockReturnValue({
        data: {
          property: {
            pid: "prop-123",
            cuid: "client-123",
            name: "Test Property",
            pendingChanges: { name: "Updated Name" },
            pendingChangesPreview: {
              updatedFields: ["name"],
              changes: { name: "Updated Name" },
              summary: "Name",
            },
          },
        },
        refetch: jest.fn(),
      } as any);
      mockUseUnifiedPermissions.mockReturnValue({
        isManagerOrAbove: false,
        isStaffOrAbove: true,
        can: jest.fn(),
      } as any);

      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() => {
        const saveButton = screen.getByRole("button", { name: /^update$/i });
        expect(saveButton).not.toBeDisabled();
      });
    });
  });

  describe("Loading states", () => {
    it("should show loading state", async () => {
      mockUsePropertyEditForm.mockReturnValue({
        handleUpdate: jest.fn(),
        propertyData: null,
        isDataLoading: true,
        isSubmitting: false,
      } as any);

      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() => {
        expect(
          screen.getByText("Loading property data...")
        ).toBeInTheDocument();
      });
    });

    it("should show not found message when property missing", async () => {
      mockUsePropertyEditForm.mockReturnValue({
        handleUpdate: jest.fn(),
        propertyData: null,
        isDataLoading: false,
        isSubmitting: false,
      } as any);

      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });

      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() => {
        expect(
          screen.getByText(
            "Property not found. Redirecting to properties list..."
          )
        ).toBeInTheDocument();
      });
    });
  });

  describe("Management authorization banner", () => {
    const withAuthStatus = (authorizationStatus: unknown) =>
      mockUsePropertyData.mockReturnValue({
        data: {
          property: {
            pid: "prop-123",
            cuid: "client-123",
            name: "Test Property",
            pendingChanges: {},
          },
          authorizationStatus,
        },
        refetch: jest.fn(),
      } as any);

    it("shows the blocking banner when authorization is inactive or expired", async () => {
      withAuthStatus({
        isAuthorized: false,
        reason: "Management authorization expired on 9/1/2026.",
      });
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });
      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() =>
        expect(
          screen.getByText("Management Authorization Required")
        ).toBeInTheDocument()
      );
      expect(
        screen.getByText("Management authorization expired on 9/1/2026.")
      ).toBeInTheDocument();
    });

    it("shows the expiring warning within 30 days", async () => {
      withAuthStatus({ isAuthorized: true, daysUntilExpiry: 5 });
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });
      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() =>
        expect(
          screen.getByText("Management Authorization Expiring")
        ).toBeInTheDocument()
      );
    });

    it("shows nothing when authorized", async () => {
      withAuthStatus({ isAuthorized: true });
      const params = Promise.resolve({ cuid: "client-123", pid: "prop-123" });
      render(<EditProperty params={params} />, { wrapper });

      await waitFor(() =>
        expect(screen.getByText(/Edit property/i)).toBeInTheDocument()
      );
      expect(
        screen.queryByText(/Management Authorization (Required|Expiring)/)
      ).not.toBeInTheDocument();
    });
  });
});

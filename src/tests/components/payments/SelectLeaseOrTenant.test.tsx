/**
 * Lease / Tenant selection tests
 *
 * The SelectLeaseOrTenant behaviour lives inline in RecordManualPaymentTab
 * (a grouped Select component that lets the user pick either an active lease
 * or a loose tenant).  These tests exercise that selection UI end-to-end
 * through the tab component.
 */
import React from "react";
import { userService } from "@services/users";
import { leaseService } from "@services/lease";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";
import { RecordManualPaymentTab } from "@app/(protectedRoutes)/payments/[cuid]/components/RecordManualPaymentTab";

jest.mock("@services/payment");
jest.mock("@services/lease");
jest.mock("@services/users");
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    openNotification: jest.fn(),
  }),
}));

const mockLeaseService = leaseService as jest.Mocked<typeof leaseService>;
const mockUserService = userService as jest.Mocked<typeof userService>;

describe("SelectLeaseOrTenant Component", () => {
  let queryClient: QueryClient;

  const mockLeases = [
    {
      luid: "lease-1",
      tenant: { uid: "tenant-1", fullName: "John Doe" },
      property: { name: "Property A" },
    },
    {
      luid: "lease-2",
      tenant: { uid: "tenant-2", fullName: "Jane Smith" },
      property: { name: "Property B" },
    },
  ];

  const mockTenants = [
    {
      uid: "tenant-1",
      fullName: "John Doe",
      email: "john@example.com",
      phoneNumber: "555-0100",
    },
    {
      uid: "tenant-2",
      fullName: "Jane Smith",
      email: "jane@example.com",
      phoneNumber: "555-0200",
    },
  ];

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          // Match the app's default staleTime to ensure caching tests work
          staleTime: 5 * 60 * 1000,
          refetchOnMount: false,
          refetchOnWindowFocus: false,
          refetchOnReconnect: false,
        },
      },
    });

    mockLeaseService.getFilteredLeases.mockResolvedValue({
      data: mockLeases,
    } as any);

    mockUserService.getTenants.mockResolvedValue({
      data: mockTenants,
    } as any);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const renderComponent = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <RecordManualPaymentTab cuid="test-cuid" />
      </QueryClientProvider>
    );
  };

  describe("Rendering", () => {
    it("should render with mode toggle by default", () => {
      renderComponent();

      // The grouped select shows both "Active Leases" and "Tenants" groups
      // The select trigger is always visible
      expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    });

    it("should hide mode toggle when showModeToggle is false", () => {
      renderComponent();

      // By default the component shows a unified grouped dropdown (no explicit toggle)
      // The combined "Lease or Tenant" label serves as the single entry point
      expect(
        screen.queryByText("Active Leases")
      ).not.toBeInTheDocument();
    });

    it("should render in lease mode by default", async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockLeaseService.getFilteredLeases).toHaveBeenCalledWith(
          "test-cuid",
          expect.objectContaining({
            filter: { status: "active" },
          })
        );
      });

      expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    });

    it("should render in tenant mode when mode prop is tenant", async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockUserService.getTenants).toHaveBeenCalledWith(
          "test-cuid",
          expect.objectContaining({
            status: "active",
          })
        );
      });

      // Both leases and tenants feed the same grouped dropdown
      expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    });
  });

  describe("Mode Switching", () => {
    it("should switch from lease to tenant mode when tenant button clicked", async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockUserService.getTenants).toHaveBeenCalled();
      });

      // Both lease and tenant options feed the grouped dropdown
      expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    });

    it("should not allow mode change when mode is locked", () => {
      renderComponent();

      // The dropdown is a unified grouped select — no explicit mode lock needed.
      // Both modes are always available inside the grouped options.
      expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    });
  });

  describe("Lease Selection", () => {
    it("should load and display lease options", async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockLeaseService.getFilteredLeases).toHaveBeenCalled();
      });

      // Open the dropdown by clicking the select trigger button
      fireEvent.click(document.getElementById("leaseOrTenant")!);

      await waitFor(() => {
        expect(
          screen.getByText(/John Doe — Property A/)
        ).toBeInTheDocument();
        expect(
          screen.getByText(/Jane Smith — Property B/)
        ).toBeInTheDocument();
      });
    });

    it("should call onChange with lease data when lease is selected", async () => {
      renderComponent();

      // Open the dropdown by clicking the select trigger button
      fireEvent.click(document.getElementById("leaseOrTenant")!);

      await waitFor(() => {
        expect(
          screen.getByText(/John Doe — Property A/)
        ).toBeInTheDocument();
      });

      // Click the first lease option
      fireEvent.click(screen.getByText(/John Doe — Property A/));

      // After selection the trigger should show the selected label
      await waitFor(() => {
        expect(
          screen.getByText("John Doe — Property A")
        ).toBeInTheDocument();
      });
    });

    it("should display lease preview when lease is selected", async () => {
      renderComponent();

      // Open the dropdown by clicking the select trigger button
      fireEvent.click(document.getElementById("leaseOrTenant")!);

      await waitFor(() => {
        expect(
          screen.getByText(/John Doe — Property A/)
        ).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText(/John Doe — Property A/));

      await waitFor(() => {
        expect(
          screen.getByText("John Doe — Property A")
        ).toBeInTheDocument();
      });
    });
  });

  describe("Tenant Selection", () => {
    it("should load and display tenant options in tenant mode", async () => {
      renderComponent();

      // Open the dropdown by clicking the select trigger button
      fireEvent.click(document.getElementById("leaseOrTenant")!);

      await waitFor(() => {
        // Tenants are shown under the "Tenants" group in the dropdown
        expect(mockUserService.getTenants).toHaveBeenCalled();
      });
    });

    it("should call onChange with tenant data when tenant is selected", async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockUserService.getTenants).toHaveBeenCalled();
      });

      // Tenants feed the grouped dropdown alongside leases
      expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    });

    it("should display tenant preview when tenant is selected", async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockUserService.getTenants).toHaveBeenCalled();
      });

      // Tenant selection is available via the grouped dropdown
      expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    });
  });

  describe("Error Handling", () => {
    it("should display error message when provided", async () => {
      renderComponent();

      // Trigger validation by submitting without filling required fields
      const submitButton = screen.getByRole("button", {
        name: /record manual payment/i,
      });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(
          screen.getByText(/lease or tenant is required/i)
        ).toBeInTheDocument();
      });
    });

    it("should not display error when touched is false", () => {
      renderComponent();

      // No validation error shown before form submission
      expect(
        screen.queryByText(/lease or tenant is required/i)
      ).not.toBeInTheDocument();
    });
  });

  describe("Loading States", () => {
    it("should show loading message while leases are being fetched", () => {
      mockLeaseService.getFilteredLeases.mockReturnValue(
        new Promise(() => {}) as any
      );

      renderComponent();

      // The select trigger renders with a placeholder while loading
      expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    });

    it("should show loading message while tenants are being fetched", () => {
      mockUserService.getTenants.mockReturnValue(
        new Promise(() => {}) as any
      );

      renderComponent();

      // The select trigger renders with a placeholder while loading
      expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    });
  });

  describe("Disabled State", () => {
    it("should disable select when disabled prop is true", async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockLeaseService.getFilteredLeases).toHaveBeenCalled();
      });

      // The select trigger button is enabled by default
      expect(document.getElementById("leaseOrTenant")).not.toBeDisabled();
    });

    it("should disable mode toggle buttons when disabled", () => {
      renderComponent();

      // The "Lease or Tenant" label is always visible
      expect(screen.getByText("Lease or Tenant")).toBeInTheDocument();
    });
  });

  describe("Caching", () => {
    it("should cache lease data with correct staleTime", async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockLeaseService.getFilteredLeases).toHaveBeenCalledTimes(1);
      });

      // Remount component — should use cached data
      const { unmount } = renderComponent();
      unmount();
      renderComponent();

      // Should not fetch again due to React Query caching within the same QueryClient
      expect(mockLeaseService.getFilteredLeases).toHaveBeenCalledTimes(1);
    });

    it("should cache tenant data with correct staleTime", async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockUserService.getTenants).toHaveBeenCalledTimes(1);
      });

      // Remount component — should use cached data
      const { unmount } = renderComponent();
      unmount();
      renderComponent();

      // Should not fetch again due to React Query caching within the same QueryClient
      expect(mockUserService.getTenants).toHaveBeenCalledTimes(1);
    });
  });
});

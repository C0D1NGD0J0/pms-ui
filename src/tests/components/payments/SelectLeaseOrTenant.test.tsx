import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SelectLeaseOrTenant } from "@components/FormElements/SelectLeaseOrTenant";
import { leaseService } from "@services/lease";
import { userService } from "@services/users";

// Mock services
jest.mock("@services/lease");
jest.mock("@services/users");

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
        queries: { retry: false },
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

  const renderComponent = (props = {}) => {
    const defaultProps = {
      cuid: "test-cuid",
      value: null,
      onChange: jest.fn(),
      ...props,
    };

    return render(
      <QueryClientProvider client={queryClient}>
        <SelectLeaseOrTenant {...defaultProps} />
      </QueryClientProvider>
    );
  };

  describe("Rendering", () => {
    it("should render with mode toggle by default", () => {
      renderComponent();

      expect(screen.getByText("By Lease")).toBeInTheDocument();
      expect(screen.getByText("By Tenant")).toBeInTheDocument();
    });

    it("should hide mode toggle when showModeToggle is false", () => {
      renderComponent({ showModeToggle: false });

      expect(screen.queryByText("By Lease")).not.toBeInTheDocument();
      expect(screen.queryByText("By Tenant")).not.toBeInTheDocument();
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

      expect(screen.getByLabelText("Lease")).toBeInTheDocument();
    });

    it("should render in tenant mode when mode prop is tenant", async () => {
      renderComponent({ mode: "tenant" });

      await waitFor(() => {
        expect(mockUserService.getTenants).toHaveBeenCalledWith(
          "test-cuid",
          expect.objectContaining({
            status: "active",
          })
        );
      });

      expect(screen.getByLabelText("Tenant")).toBeInTheDocument();
    });
  });

  describe("Mode Switching", () => {
    it("should switch from lease to tenant mode when tenant button clicked", async () => {
      const onChange = jest.fn();
      renderComponent({ onChange });

      const tenantButton = screen.getByText("By Tenant");
      fireEvent.click(tenantButton);

      await waitFor(() => {
        expect(mockUserService.getTenants).toHaveBeenCalled();
      });

      expect(onChange).toHaveBeenCalledWith(null); // Clear selection on mode change
      expect(screen.getByLabelText("Tenant")).toBeInTheDocument();
    });

    it("should not allow mode change when mode is locked", () => {
      const onChange = jest.fn();
      renderComponent({ mode: "lease", onChange });

      const tenantButton = screen.getByText("By Tenant");
      fireEvent.click(tenantButton);

      // Should not switch mode or call onChange
      expect(onChange).not.toHaveBeenCalled();
      expect(mockUserService.getTenants).not.toHaveBeenCalled();
    });
  });

  describe("Lease Selection", () => {
    it("should load and display lease options", async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText(/John Doe — Property A/)).toBeInTheDocument();
        expect(screen.getByText(/Jane Smith — Property B/)).toBeInTheDocument();
      });
    });

    it("should call onChange with lease data when lease is selected", async () => {
      const onChange = jest.fn();
      renderComponent({ onChange });

      await waitFor(() => {
        expect(screen.getByLabelText("Lease")).toBeInTheDocument();
      });

      const select = screen.getByLabelText("Lease") as HTMLSelectElement;
      fireEvent.change(select, { target: { value: "lease-1" } });

      expect(onChange).toHaveBeenCalledWith({
        leaseId: "lease-1",
        tenantId: "tenant-1",
        lease: mockLeases[0],
        tenant: mockLeases[0].tenant,
      });
    });

    it("should display lease preview when lease is selected", async () => {
      const mockSelection = {
        leaseId: "lease-1",
        tenantId: "tenant-1",
        lease: mockLeases[0],
        tenant: mockLeases[0].tenant,
      };

      renderComponent({ value: mockSelection });

      await waitFor(() => {
        expect(screen.getByText("John Doe")).toBeInTheDocument();
        expect(screen.getByText("Property A")).toBeInTheDocument();
      });
    });
  });

  describe("Tenant Selection", () => {
    it("should load and display tenant options in tenant mode", async () => {
      renderComponent({ mode: "tenant" });

      await waitFor(() => {
        expect(screen.getByText("John Doe")).toBeInTheDocument();
        expect(screen.getByText("Jane Smith")).toBeInTheDocument();
      });
    });

    it("should call onChange with tenant data when tenant is selected", async () => {
      const onChange = jest.fn();
      renderComponent({ mode: "tenant", onChange });

      await waitFor(() => {
        expect(screen.getByLabelText("Tenant")).toBeInTheDocument();
      });

      const select = screen.getByLabelText("Tenant") as HTMLSelectElement;
      fireEvent.change(select, { target: { value: "tenant-1" } });

      expect(onChange).toHaveBeenCalledWith({
        tenantId: "tenant-1",
        tenant: mockTenants[0],
      });
    });

    it("should display tenant preview when tenant is selected", async () => {
      const mockSelection = {
        tenantId: "tenant-1",
        tenant: mockTenants[0],
      };

      renderComponent({ mode: "tenant", value: mockSelection });

      await waitFor(() => {
        expect(screen.getByText("John Doe")).toBeInTheDocument();
        expect(screen.getByText("john@example.com")).toBeInTheDocument();
        expect(screen.getByText("555-0100")).toBeInTheDocument();
      });
    });
  });

  describe("Error Handling", () => {
    it("should display error message when provided", () => {
      renderComponent({ error: "This field is required", touched: true });

      expect(screen.getByText("This field is required")).toBeInTheDocument();
    });

    it("should not display error when touched is false", () => {
      renderComponent({ error: "This field is required", touched: false });

      expect(
        screen.queryByText("This field is required")
      ).not.toBeInTheDocument();
    });
  });

  describe("Loading States", () => {
    it("should show loading message while leases are being fetched", () => {
      mockLeaseService.getFilteredLeases.mockReturnValue(
        new Promise(() => {}) as any
      );

      renderComponent();

      expect(screen.getByText("Loading leases...")).toBeInTheDocument();
    });

    it("should show loading message while tenants are being fetched", () => {
      mockUserService.getTenants.mockReturnValue(new Promise(() => {}) as any);

      renderComponent({ mode: "tenant" });

      expect(screen.getByText("Loading tenants...")).toBeInTheDocument();
    });
  });

  describe("Disabled State", () => {
    it("should disable select when disabled prop is true", async () => {
      renderComponent({ disabled: true });

      await waitFor(() => {
        expect(screen.getByLabelText("Lease")).toBeInTheDocument();
      });

      const select = screen.getByLabelText("Lease") as HTMLSelectElement;
      expect(select).toBeDisabled();
    });

    it("should disable mode toggle buttons when disabled", () => {
      renderComponent({ disabled: true });

      const leaseButton = screen.getByText("By Lease");
      const tenantButton = screen.getByText("By Tenant");

      expect(leaseButton).toBeDisabled();
      expect(tenantButton).toBeDisabled();
    });
  });

  describe("Caching", () => {
    it("should cache lease data with correct staleTime", async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockLeaseService.getFilteredLeases).toHaveBeenCalledTimes(1);
      });

      // Remount component - should use cached data
      const { unmount } = renderComponent();
      unmount();
      renderComponent();

      // Should not fetch again due to caching
      expect(mockLeaseService.getFilteredLeases).toHaveBeenCalledTimes(1);
    });

    it("should cache tenant data with correct staleTime", async () => {
      renderComponent({ mode: "tenant" });

      await waitFor(() => {
        expect(mockUserService.getTenants).toHaveBeenCalledTimes(1);
      });

      // Remount component - should use cached data
      const { unmount } = renderComponent({ mode: "tenant" });
      unmount();
      renderComponent({ mode: "tenant" });

      // Should not fetch again due to caching
      expect(mockUserService.getTenants).toHaveBeenCalledTimes(1);
    });
  });
});

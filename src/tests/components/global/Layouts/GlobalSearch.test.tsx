import React from "react";
import "@testing-library/jest-dom";
import { searchService } from "@services/search";
import { GlobalSearch } from "@components/Layouts/Navbar/GlobalSearch";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";

const mockPush = jest.fn();
// Plan includes every feature unless a test turns one off
let mockMissingFeatures: string[] = [];
jest.mock("@hooks/contexts/EntitlementsContext", () => ({
  useEntitlements: () => ({
    hasFeature: (feature: string) => !mockMissingFeatures.includes(feature),
  }),
}));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/",
}));

let mockUser: Record<string, unknown> = { client: { cuid: "cuid-1" } };
jest.mock("@store/auth.store", () => ({
  ...jest.requireActual("@store/auth.store"),
  useAuth: () => ({ isLoggedIn: true, user: mockUser }),
}));

jest.mock("@services/search", () => ({
  searchService: { globalSearch: jest.fn() },
}));

const mockGlobalSearch = searchService.globalSearch as jest.MockedFunction<
  typeof searchService.globalSearch
>;

// test-utils mocks next/navigation itself, so render with a bare query client
const renderSearch = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <GlobalSearch />
    </QueryClientProvider>
  );

describe("GlobalSearch", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockMissingFeatures = [];
    mockUser = { client: { cuid: "cuid-1" } };
    mockGlobalSearch.mockResolvedValue({
      results: [
        {
          type: "property",
          id: "pid-1",
          title: "Kensington Terrace",
          subtitle: "88 Kensington Ave",
        },
        {
          type: "lease",
          id: "luid-1",
          title: "LEASE-0042",
          subtitle: "88 Kensington Ave",
          status: "active",
        },
      ],
    });
  });

  const openModal = () =>
    fireEvent.click(screen.getByPlaceholderText(/search properties, tenants/i));

  const getModalSearchInput = () =>
    screen.getByPlaceholderText(/search by name, address/i);

  const typeQuery = (value: string) =>
    fireEvent.change(getModalSearchInput(), { target: { value } });

  it("opens the search modal when the navbar input is clicked", () => {
    renderSearch();

    expect(
      screen.queryByPlaceholderText(/search by name, address/i)
    ).not.toBeInTheDocument();
    openModal();

    expect(getModalSearchInput()).toBeInTheDocument();
    expect(getModalSearchInput()).toHaveFocus();
  });

  it("opens the search modal with Cmd/Ctrl+K", () => {
    renderSearch();

    fireEvent.keyDown(document, { key: "k", metaKey: true });
    expect(getModalSearchInput()).toBeInTheDocument();
  });

  it("asks for more characters and doesn't search under 2 characters", async () => {
    renderSearch();
    openModal();

    typeQuery("k");

    expect(
      screen.getByText("Type at least 2 characters to search")
    ).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(mockGlobalSearch).not.toHaveBeenCalled();
  });

  it("shows results with their type and status", async () => {
    renderSearch();
    openModal();

    typeQuery("ken");

    expect(await screen.findByText("Kensington Terrace")).toBeInTheDocument();
    expect(mockGlobalSearch).toHaveBeenCalledWith("cuid-1", "ken");
    expect(screen.getByText("LEASE-0042")).toBeInTheDocument();
    expect(screen.getByText("active")).toBeInTheDocument();
    expect(screen.getAllByText("Property").length).toBeGreaterThan(0);
  });

  it("shows a no-results message when nothing matches", async () => {
    mockGlobalSearch.mockResolvedValue({ results: [] });
    renderSearch();
    openModal();

    typeQuery("zzz");

    expect(await screen.findByText("No results for “zzz”")).toBeInTheDocument();
  });

  it("navigates to the result and closes the modal when a row is clicked", async () => {
    renderSearch();
    openModal();
    typeQuery("ken");

    fireEvent.click(await screen.findByText("LEASE-0042"));

    expect(mockPush).toHaveBeenCalledWith("/leases/cuid-1/luid-1");
    await waitFor(() =>
      expect(
        screen.queryByPlaceholderText(/search by name, address/i)
      ).not.toBeInTheDocument()
    );
  });

  describe("staff and vendor results", () => {
    const peopleResults = {
      results: [
        {
          type: "staff" as const,
          id: "uid-9",
          title: "Sam Staff",
          subtitle: "Leasing agent",
        },
        {
          type: "vendor" as const,
          id: "vuid-1",
          title: "Ace Plumbing",
          subtitle: "Bo Ace",
        },
      ],
    };

    beforeEach(() => mockGlobalSearch.mockResolvedValue(peopleResults));

    it("opens a staff member's page", async () => {
      renderSearch();
      openModal();
      typeQuery("sam");

      fireEvent.click(await screen.findByText("Sam Staff"));

      expect(mockPush).toHaveBeenCalledWith("/users/cuid-1/staff/uid-9");
    });

    it("opens a vendor's page by its vendor id", async () => {
      renderSearch();
      openModal();
      typeQuery("ace");

      fireEvent.click(await screen.findByText("Ace Plumbing"));

      expect(mockPush).toHaveBeenCalledWith("/users/cuid-1/vendors/vuid-1");
    });

    it("hides vendors when the plan has no vendor management", async () => {
      mockMissingFeatures = ["vendorManagement"];
      renderSearch();
      openModal();
      typeQuery("ace");

      expect(await screen.findByText("Sam Staff")).toBeInTheDocument();
      expect(screen.queryByText("Ace Plumbing")).not.toBeInTheDocument();
    });

    it("hides staff results from staff whose department can't open the staff pages", async () => {
      mockUser = {
        client: { cuid: "cuid-1", role: "staff" },
        employeeInfo: { department: "maintenance" },
      };
      renderSearch();
      openModal();
      typeQuery("sam");

      await waitFor(() => expect(mockGlobalSearch).toHaveBeenCalled());
      expect(screen.queryByText("Sam Staff")).not.toBeInTheDocument();
    });
  });
});

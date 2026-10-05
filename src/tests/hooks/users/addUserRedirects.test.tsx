import { renderHook } from "@testing-library/react";
import { useStaffLogic } from "@app/(protectedRoutes)/users/[cuid]/staff/hook/useStaffLogic";
import { useVendorsLogic } from "@app/(protectedRoutes)/users/[cuid]/vendors/hook/useVendorsLogic";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@hooks/useTour", () => ({ useTour: jest.fn() }));
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({}),
}));

const listResult = {
  pagination: {},
  totalCount: 0,
  isLoading: false,
  handleSortDirectionChange: jest.fn(),
  handlePageChange: jest.fn(),
  handleSortByChange: jest.fn(),
  handleServiceTypeFilter: jest.fn(),
  handleSearch: jest.fn(),
};
const mutation = {
  mutate: jest.fn(),
  mutateAsync: jest.fn(),
  isPending: false,
};

jest.mock("@app/(protectedRoutes)/users/shared-hooks", () => ({
  useGetUserStats: () => ({ stats: null, isLoading: false }),
}));
jest.mock("@app/(protectedRoutes)/users/[cuid]/staff/hooks", () => ({
  useGetEmployees: () => ({ ...listResult, employees: [], sortOptions: [] }),
  useRemoveEmployee: () => mutation,
  useReconnectEmployee: () => mutation,
}));
jest.mock("@app/(protectedRoutes)/users/[cuid]/vendors/hooks", () => ({
  useGetVendors: () => ({ ...listResult, vendors: [], serviceOptions: [] }),
  useGetVendorStats: () => ({ stats: null }),
  useRemoveVendor: () => mutation,
  useReconnectVendor: () => mutation,
}));

describe("add user buttons go to the single invite flow", () => {
  beforeEach(() => mockPush.mockClear());

  it("employees open add-users with the staff role preselected", () => {
    const { result } = renderHook(() => useStaffLogic("client-1"));
    result.current.handleAddNewEmployee();
    expect(mockPush).toHaveBeenCalledWith(
      "/users/client-1/add-users?role=staff"
    );
  });

  it("vendors open add-users with the vendor role preselected", () => {
    const { result } = renderHook(() => useVendorsLogic("client-1"));
    result.current.handleAddNewVendor();
    expect(mockPush).toHaveBeenCalledWith(
      "/users/client-1/add-users?role=vendor"
    );
  });
});

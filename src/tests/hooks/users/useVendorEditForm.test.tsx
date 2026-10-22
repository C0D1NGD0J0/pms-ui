import { userService } from "@services/users";
import { useNotification } from "@hooks/useNotification";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  useUpdateVendor,
  useGetVendor,
} from "@users/vendors/hooks/vendorHooks";
import { useVendorEditForm } from "@app/(protectedRoutes)/users/[cuid]/user-edit/[uid]/hooks/useVendorEditForm";

jest.mock("@services/users");
jest.mock("@hooks/useNotification");
jest.mock("@users/vendors/hooks/vendorHooks");
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const mockedUserService = userService as jest.Mocked<typeof userService>;
const mockedUseGetVendor = useGetVendor as jest.MockedFunction<
  typeof useGetVendor
>;
const mockedUseUpdateVendor = useUpdateVendor as jest.MockedFunction<
  typeof useUpdateVendor
>;

describe("useVendorEditForm", () => {
  const cuid = "CLIENT000001";
  const vuid = "GNTM8EMXMA2Z";
  const primaryUserUid = "PRIMARYUSER1";

  const vendor = {
    profile: {
      uid: primaryUserUid,
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      phoneNumber: "+15555550100",
    },
    vendorInfo: { vuid, companyName: "Acme Repairs", businessType: "plumbing" },
  };

  let queryClient: QueryClient;
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    (useNotification as jest.Mock).mockReturnValue({
      openNotification: jest.fn(),
    });
    mockedUseGetVendor.mockReturnValue({
      vendor,
      isLoading: false,
      isError: false,
    } as any);
    mockedUseUpdateVendor.mockReturnValue({
      mutateAsync: jest.fn().mockResolvedValue({}),
      isPending: false,
    } as any);
    mockedUserService.updateUserProfile.mockResolvedValue({} as any);
  });

  it("saves profile changes against the primary account holder's uid, not the route vuid", async () => {
    const { result } = renderHook(
      () => useVendorEditForm({ cuid, uid: vuid }),
      { wrapper }
    );

    await waitFor(() =>
      expect(result.current.form.values.personalInfo.firstName).toBe("Ada")
    );

    act(() => {
      result.current.form.setFieldValue("personalInfo.firstName", "Augusta");
    });
    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockedUserService.updateUserProfile).toHaveBeenCalledWith(
      cuid,
      primaryUserUid,
      expect.objectContaining({
        personalInfo: expect.objectContaining({ firstName: "Augusta" }),
      })
    );
    expect(mockedUserService.updateUserProfile).not.toHaveBeenCalledWith(
      cuid,
      vuid,
      expect.anything()
    );
  });
});

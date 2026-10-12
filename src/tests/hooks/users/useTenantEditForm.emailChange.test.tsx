import React from "react";
import { useForm } from "@mantine/form";
import { userService } from "@services/users";
import { useNotification } from "@hooks/useNotification";
import { renderHook, waitFor, act } from "@testing-library/react";
import { TenantFormValues } from "@validations/tenant.validations";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useTenantEditForm } from "@app/(protectedRoutes)/users/[cuid]/tenants/hooks/useTenantEditForm";

jest.mock("@services/users");
jest.mock("@hooks/useNotification");

const mockedUserService = userService as jest.Mocked<typeof userService>;
const mockedUseNotification = useNotification as jest.MockedFunction<
  typeof useNotification
>;

const CUID = "client-123";
const UID = "tenant-456";

// The axios client unwraps the API envelope, so the hook receives the tenant directly
const tenantDetails = (pendingEmail: string | null = null): any => ({
  profile: {
    firstName: "Jane",
    lastName: "Doe",
    email: "jane@old.com",
    pendingEmail,
    phoneNumber: "",
    avatar: {},
  },
  tenantInfo: { employerInfo: [], rentalReferences: [], pets: [] },
});

describe("useTenantEditForm — login email changes", () => {
  const message = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    mockedUseNotification.mockReturnValue({ message } as any);
    mockedUserService.updateTenant.mockResolvedValue({ success: true });
    mockedUserService.requestEmailChange.mockResolvedValue({
      success: true,
      data: { pendingEmail: "jane@new.com" },
    });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const renderEditForm = () =>
    renderHook(
      () => {
        const tenantForm = useForm<TenantFormValues>({
          initialValues: {
            personalInfo: { firstName: "", lastName: "", email: "" },
            tenantInfo: {},
          } as unknown as TenantFormValues,
        });
        return {
          tenantForm,
          ...useTenantEditForm({ tenantForm, cuid: CUID, uid: UID }),
        };
      },
      { wrapper }
    );

  it("requests a verified email change instead of sending personalInfo.email", async () => {
    mockedUserService.getClientTenantDetails.mockResolvedValue(tenantDetails());
    const { result } = renderEditForm();
    await waitFor(() => expect(result.current.isDataLoading).toBe(false));

    act(() => {
      result.current.tenantForm.setFieldValue(
        "personalInfo.email",
        "jane@new.com"
      );
      result.current.tenantForm.setFieldValue(
        "personalInfo.firstName",
        "Janet"
      );
    });
    await act(async () => {
      await result.current.handleUpdate();
    });

    expect(mockedUserService.requestEmailChange).toHaveBeenCalledWith(
      CUID,
      UID,
      "jane@new.com"
    );
    const [, , payload] = mockedUserService.updateTenant.mock.calls[0];
    expect(payload.personalInfo).toEqual({ firstName: "Janet" });
    expect(JSON.stringify(payload)).not.toContain("jane@new.com");
    // The login email stays the current one until the link is confirmed
    expect(result.current.tenantForm.values.personalInfo.email).toBe(
      "jane@old.com"
    );
  });

  it("skips the profile PATCH when only the email changed", async () => {
    mockedUserService.getClientTenantDetails.mockResolvedValue(tenantDetails());
    const { result } = renderEditForm();
    await waitFor(() => expect(result.current.isDataLoading).toBe(false));

    act(() => {
      result.current.tenantForm.setFieldValue(
        "personalInfo.email",
        "jane@new.com"
      );
    });
    await act(async () => {
      await result.current.handleUpdate();
    });

    expect(mockedUserService.updateTenant).not.toHaveBeenCalled();
    expect(mockedUserService.requestEmailChange).toHaveBeenCalledTimes(1);
  });

  it("exposes the pending email with resend and cancel actions", async () => {
    mockedUserService.getClientTenantDetails.mockResolvedValue(
      tenantDetails("jane@pending.com")
    );
    mockedUserService.cancelEmailChange.mockResolvedValue({ success: true });
    const { result } = renderEditForm();
    await waitFor(() => expect(result.current.isDataLoading).toBe(false));

    const banner = result.current.emailChangeBanner;
    expect(banner.pendingEmail).toBe("jane@pending.com");
    expect(banner.currentEmail).toBe("jane@old.com");

    act(() => banner.onResend());
    await waitFor(() =>
      expect(mockedUserService.requestEmailChange).toHaveBeenCalledWith(
        CUID,
        UID,
        "jane@pending.com"
      )
    );
    await waitFor(() =>
      expect(message.success).toHaveBeenCalledWith(
        "A new confirmation link was sent to jane@pending.com."
      )
    );
    act(() => result.current.emailChangeBanner.onCancel());
    await waitFor(() =>
      expect(mockedUserService.cancelEmailChange).toHaveBeenCalledWith(
        CUID,
        UID
      )
    );
  });
});

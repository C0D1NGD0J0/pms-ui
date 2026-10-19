import React from "react";
import { useForm } from "@mantine/form";
import { userService } from "@services/users";
import { usePendingMediaStore } from "@store/pendingMedia.store";
import { renderHook, waitFor, act } from "@testing-library/react";
import { TenantFormValues } from "@validations/tenant.validations";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { CURRENT_USER_QUERY_KEY, USER_QUERY_KEYS } from "@utils/constants";
import { useTenantEditForm } from "@app/(protectedRoutes)/users/[cuid]/tenants/hooks/useTenantEditForm";

jest.mock("@services/users");
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    message: { success: jest.fn(), error: jest.fn(), info: jest.fn() },
  }),
}));
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ user: { uid: "tenant-456" } }),
}));

const mockedUserService = userService as jest.Mocked<typeof userService>;

const CUID = "client-123";
const UID = "tenant-456";
const TENANT_KEY = [...USER_QUERY_KEYS.getClientTenant(CUID, UID), "all"];
const savedAvatar = {
  url: "https://s3/new.png",
  key: "avatars/new.png",
  filename: "new.png",
};

// Tenant details carry the avatar as a plain url string
const tenantDetails = (): any => ({
  profile: {
    firstName: "Jane",
    lastName: "Doe",
    email: "jane@example.com",
    phoneNumber: "",
    avatar: "https://s3/old.png",
  },
  tenantInfo: { employerInfo: [], rentalReferences: [], pets: [] },
});

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

beforeAll(() => {
  global.URL.createObjectURL = jest.fn(() => "blob:avatar-preview");
  global.URL.revokeObjectURL = jest.fn();
});

describe("tenant portal profile photo — saved with the profile", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    usePendingMediaStore.setState({ itemsByScope: {} });
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    // Later refetches never settle, so the cache keeps what the save seeded
    mockedUserService.getClientTenantDetails
      .mockResolvedValueOnce(tenantDetails())
      .mockReturnValue(new Promise(() => {}));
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

  const pickPhoto = (
    result: ReturnType<typeof renderEditForm>["result"],
    photo: File
  ) =>
    act(() => {
      result.current.tenantForm.setFieldValue("personalInfo.avatar", {
        ...result.current.tenantForm.values.personalInfo.avatar,
        filename: photo.name,
        file: photo,
      });
    });

  it("reads the saved avatar url from the tenant details", async () => {
    const { result } = renderEditForm();
    await waitFor(() => expect(result.current.isDataLoading).toBe(false));

    expect(result.current.tenantForm.values.personalInfo.avatar?.url).toBe(
      "https://s3/old.png"
    );
  });

  it("shows the photo as uploading, then seeds the saved avatar and refreshes the navbar", async () => {
    const save = deferred<unknown>();
    mockedUserService.updateTenant.mockReturnValue(save.promise as any);
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
    const { result } = renderEditForm();
    await waitFor(() => expect(result.current.isDataLoading).toBe(false));
    const photo = new File(["x"], "new.png", { type: "image/png" });
    pickPhoto(result, photo);

    let submit!: Promise<void>;
    act(() => {
      submit = result.current.handleUpdate() as unknown as Promise<void>;
    });
    await waitFor(() =>
      expect(result.current.avatarUploadStatus).toBe("uploading")
    );

    await act(async () => {
      save.resolve({ uid: UID, personalInfo: { avatar: savedAvatar } });
      await submit;
    });

    const [, , payload] = mockedUserService.updateTenant.mock.calls[0];
    expect(payload.personalInfo.avatar.file).toBe(photo);
    expect(JSON.stringify(payload)).not.toContain("blob:");
    expect((queryClient.getQueryData(TENANT_KEY) as any).profile.avatar).toBe(
      savedAvatar.url
    );
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: CURRENT_USER_QUERY_KEY,
      refetchType: "all",
    });
    expect(result.current.avatarUploadStatus).toBeUndefined();
  });

  it("marks the photo as failed when the save fails", async () => {
    mockedUserService.updateTenant.mockRejectedValue(new Error("Too large"));
    const { result } = renderEditForm();
    await waitFor(() => expect(result.current.isDataLoading).toBe(false));
    pickPhoto(result, new File(["x"], "new.png", { type: "image/png" }));

    await act(async () => {
      await result.current.handleUpdate();
    });

    expect(result.current.avatarUploadStatus).toBe("failed");
    expect((queryClient.getQueryData(TENANT_KEY) as any).profile.avatar).toBe(
      "https://s3/old.png"
    );
  });
});

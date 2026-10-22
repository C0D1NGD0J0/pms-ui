import React from "react";
import { userService } from "@services/users";
import { usePendingMediaStore } from "@store/pendingMedia.store";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { CURRENT_USER_QUERY_KEY, USER_QUERY_KEYS } from "@utils/constants";
import { useVendorProfileEditLogic } from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/profile/edit/hooks/useVendorProfileEditLogic";

const mockPush = jest.fn();

jest.mock("@services/users");
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ user: { uid: "vendor-user-1" } }),
}));

const mockedUserService = userService as jest.Mocked<typeof userService>;

const CUID = "client-123";
const VUID = "vendor-entity-1";
const USER_UID = "vendor-user-1";
const PROFILE_KEY = USER_QUERY_KEYS.getUserProfile(CUID, USER_UID);
const savedAvatar = {
  url: "https://s3/vendor.png",
  key: "avatars/vendor.png",
  filename: "vendor.png",
};

const profile = {
  personalInfo: {
    firstName: "Vic",
    lastName: "Vendor",
    email: "vic@vendor.com",
    phoneNumber: "",
    avatar: { url: "https://s3/old.png" },
  },
};

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

beforeAll(() => {
  global.URL.createObjectURL = jest.fn(() => "blob:vendor-preview");
  global.URL.revokeObjectURL = jest.fn();
});

describe("vendor portal profile photo — saved with the profile", () => {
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
    mockedUserService.getProfileDetails
      .mockResolvedValueOnce(profile)
      .mockReturnValue(new Promise(() => {}));
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const pickPhoto = (
    result: { current: ReturnType<typeof useVendorProfileEditLogic> },
    photo: File
  ) =>
    act(() => {
      const photoTab = result.current.accordionItems[0]
        .content as React.ReactElement<{ onFileChange: (f: File) => void }>;
      photoTab.props.onFileChange(photo);
    });

  const photoTabStatus = (result: {
    current: ReturnType<typeof useVendorProfileEditLogic>;
  }) =>
    (
      result.current.accordionItems[0].content as React.ReactElement<{
        uploadStatus?: string;
      }>
    ).props.uploadStatus;

  it("sends the picked photo, shows it uploading, then seeds the saved avatar", async () => {
    const save = deferred<unknown>();
    mockedUserService.updateUserProfile.mockReturnValue(save.promise as any);
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHook(() => useVendorProfileEditLogic(CUID, VUID), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await waitFor(() =>
      expect(
        (result.current.accordionItems[1].content as React.ReactElement<any>)
          .props.form.values.firstName
      ).toBe("Vic")
    );
    const photo = new File(["x"], "vendor.png", { type: "image/png" });
    pickPhoto(result, photo);

    let submit!: Promise<void>;
    act(() => {
      submit = result.current.handleUpdate();
    });
    await waitFor(() => expect(photoTabStatus(result)).toBe("uploading"));

    await act(async () => {
      // The service resolves with the saved profile
      save.resolve({ ...profile, personalInfo: { avatar: savedAvatar } });
      await submit;
    });

    const [, uid, payload] = mockedUserService.updateUserProfile.mock.calls[0];
    expect(uid).toBe(USER_UID);
    expect(payload.personalInfo.avatar.file).toBe(photo);
    expect(JSON.stringify(payload)).not.toContain("blob:");
    expect(
      (queryClient.getQueryData(PROFILE_KEY) as typeof profile).personalInfo
        .avatar
    ).toEqual(savedAvatar);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: CURRENT_USER_QUERY_KEY,
      refetchType: "all",
    });
    expect(mockPush).toHaveBeenCalledWith(`/vendors/${CUID}/${VUID}/profile`);
  });

  it("keeps the photo marked failed and stays on the page when the save fails", async () => {
    mockedUserService.updateUserProfile.mockRejectedValue(new Error("Nope"));
    const { result } = renderHook(() => useVendorProfileEditLogic(CUID, VUID), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await waitFor(() =>
      expect(
        (result.current.accordionItems[1].content as React.ReactElement<any>)
          .props.form.values.firstName
      ).toBe("Vic")
    );
    pickPhoto(result, new File(["x"], "vendor.png", { type: "image/png" }));

    await act(async () => {
      await result.current.handleUpdate();
    });

    expect(photoTabStatus(result)).toBe("failed");
    expect(mockPush).not.toHaveBeenCalled();
  });
});

import React from "react";
import { getMediaScope } from "@hooks/useOptimisticMedia";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { usePendingMediaStore } from "@store/pendingMedia.store";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useVendorServiceRequestDetailLogic } from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/service-requests/hooks/useVendorServiceRequestDetailLogic";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({ user: { vendorInfo: { vuid: "vuid-1" } } }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@hooks/event/useEvent", () => ({ useEvent: jest.fn() }));
jest.mock("@hooks/contexts", () => ({
  useEntitlements: () => ({
    hasFeature: () => true,
    entitlementsLoading: false,
  }),
}));
jest.mock("@users/vendors/hooks", () => ({
  useGetVendorTeamMembers: () => ({ teamMembers: [] }),
}));
jest.mock("@services/maintenance", () => ({
  maintenanceService: { getRequest: jest.fn() },
}));

const mockGetRequest = maintenanceService.getRequest as jest.Mock;

const CUID = "cuid-1";
const UID = "uid-1";
const MRUID = "MR-VENDOR01";
const REQUEST_KEY = MAINTENANCE_QUERY_KEYS.getRequest(CUID, MRUID);

const request = {
  mruid: MRUID,
  title: "Sparking outlet",
  status: "assigned",
  media: [{ url: "https://s3/outlet.png", filename: "outlet.png" }],
};

describe("vendor portal service request detail — attachments", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    usePendingMediaStore.setState({ itemsByScope: {} });
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    mockGetRequest.mockResolvedValue({ success: true, data: request });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it("refetches the request when the page mounts on a cached entry", async () => {
    queryClient.setQueryData(REQUEST_KEY, request);

    renderHook(() => useVendorServiceRequestDetailLogic(CUID, UID, MRUID), {
      wrapper,
    });

    await waitFor(() => expect(mockGetRequest).toHaveBeenCalledTimes(1));
  });

  it("lists files still being saved after the saved media, with their status", async () => {
    const { result } = renderHook(
      () => useVendorServiceRequestDetailLogic(CUID, UID, MRUID),
      { wrapper }
    );
    await waitFor(() => expect(result.current.mediaItems).toHaveLength(1));

    act(() => {
      usePendingMediaStore.getState().addItems(getMediaScope(REQUEST_KEY), [
        {
          id: "pending-1",
          file: new File(["x"], "spark.png", { type: "image/png" }),
          url: "blob:spark",
          ownsUrl: true,
          filename: "spark.png",
          type: "image",
          status: "failed",
        },
      ]);
    });

    expect(result.current.mediaItems).toEqual([
      expect.objectContaining({ url: "https://s3/outlet.png" }),
      expect.objectContaining({ url: "blob:spark", uploadStatus: "failed" }),
    ]);
  });
});

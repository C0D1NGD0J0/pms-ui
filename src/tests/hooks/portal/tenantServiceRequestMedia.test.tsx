import React from "react";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { usePendingMediaStore } from "@store/pendingMedia.store";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useTenantMaintenanceEditForm } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/service-requests/hooks/useTenantMaintenanceEditForm";

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));
jest.mock("@services/maintenance", () => ({
  maintenanceService: { getRequest: jest.fn(), updateRequest: jest.fn() },
}));

const mockGetRequest = maintenanceService.getRequest as jest.Mock;
const mockUpdateRequest = maintenanceService.updateRequest as jest.Mock;

const CUID = "cuid-1";
const UID = "tenant-1";
const MRUID = "MR-1";
const REQUEST_KEY = MAINTENANCE_QUERY_KEYS.getRequest(CUID, MRUID);
const DETAIL_URL = `/tenants/${CUID}/${UID}/service-requests/${MRUID}`;

const request = {
  mruid: MRUID,
  title: "Leaking faucet",
  description: { text: "Kitchen faucet drips all night" },
  category: "plumbing",
  priority: "high",
  status: "open",
  propertyId: "pid-1",
  availabilityInfo: { preferredDate: "2026-11-01", options: ["morning"] },
  media: [{ url: "https://s3/old.png", key: "old", status: "active" }],
};

beforeAll(() => {
  global.URL.createObjectURL = jest.fn(() => "blob:leak-preview");
  global.URL.revokeObjectURL = jest.fn();
});

describe("tenant portal service request edit — media saved with the request", () => {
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
    mockGetRequest.mockResolvedValue({ success: true, data: request });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const renderEditForm = async () => {
    const hook = renderHook(
      () => useTenantMaintenanceEditForm(CUID, UID, MRUID),
      { wrapper }
    );
    await waitFor(() =>
      expect(hook.result.current.form.values.title).toBe("Leaking faucet")
    );
    return hook;
  };

  it("caches the unwrapped request, the shape the detail page reads", async () => {
    await renderEditForm();
    expect(queryClient.getQueryData(REQUEST_KEY)).toEqual(request);
  });

  it("refetches the request when the page mounts on a cached entry", async () => {
    queryClient.setQueryData(REQUEST_KEY, request);
    await renderEditForm();
    await waitFor(() => expect(mockGetRequest).toHaveBeenCalledTimes(1));
  });

  it("shows the photo uploading, seeds the saved media, then opens the request", async () => {
    const savedMedia = [
      ...request.media,
      { url: "https://s3/leak.png", key: "leak", status: "active" },
      { url: "https://s3/gone.png", key: "gone", status: "deleted" },
    ];
    mockUpdateRequest.mockResolvedValue({
      success: true,
      data: { ...request, media: savedMedia },
    });
    const { result } = await renderEditForm();
    const photo = new File(["x"], "leak.png", { type: "image/png" });
    let mediaAtNavigation: unknown;
    mockPush.mockImplementation(() => {
      mediaAtNavigation = (
        queryClient.getQueryData(REQUEST_KEY) as typeof request
      ).media;
    });

    act(() => result.current.handleSubmit([photo]));

    expect(result.current.requestMedia.findByFile(photo)?.status).toBe(
      "uploading"
    );
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith(DETAIL_URL));
    // The detail page opens on the saved media (soft-deleted dropped), before the refetch
    expect(mediaAtNavigation).toEqual(savedMedia.slice(0, 2));
    expect(mockUpdateRequest).toHaveBeenCalledWith(
      CUID,
      MRUID,
      expect.any(Object),
      [photo]
    );
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:leak-preview");
  });

  it("keeps the photo marked failed and stays on the form when the save fails", async () => {
    mockUpdateRequest.mockRejectedValue(new Error("Upload rejected"));
    const { result } = await renderEditForm();
    const photo = new File(["x"], "leak.png", { type: "image/png" });

    act(() => result.current.handleSubmit([photo]));

    await waitFor(() =>
      expect(result.current.requestMedia.findByFile(photo)?.status).toBe(
        "failed"
      )
    );
    expect(mockPush).not.toHaveBeenCalled();
    expect(
      (queryClient.getQueryData(REQUEST_KEY) as typeof request).media
    ).toEqual(request.media);
  });
});

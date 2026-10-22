import React from "react";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";
import { usePendingMediaStore } from "@store/pendingMedia.store";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useMaintenanceEditForm } from "@app/(protectedRoutes)/service_requests/[cuid]/hooks/useMaintenanceEditForm";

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
const MRUID = "MR-1";
const REQUEST_KEY = MAINTENANCE_QUERY_KEYS.getRequest(CUID, MRUID);

const request = {
  mruid: MRUID,
  title: "Leaking faucet",
  description: { text: "Kitchen faucet drips all night" },
  category: "plumbing",
  priority: "high",
  status: "open",
  propertyId: "pid-1",
  availabilityInfo: { preferredDate: "2026-11-01", options: ["morning"] },
  media: [],
};

beforeAll(() => {
  global.URL.createObjectURL = jest.fn(() => "blob:leak-preview");
  global.URL.revokeObjectURL = jest.fn();
});

describe("useMaintenanceEditForm — media saved with the request", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usePendingMediaStore.setState({ itemsByScope: {} });
    mockGetRequest.mockResolvedValue({ success: true, data: request });
  });

  it("stores the request in the same shape the detail page reads", async () => {
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    renderHook(() => useMaintenanceEditForm(CUID, MRUID), { wrapper });

    await waitFor(() =>
      expect(queryClient.getQueryData(REQUEST_KEY)).toEqual(request)
    );
  });

  it("seeds the detail cache with the saved media and opens the request", async () => {
    const savedMedia = [
      { url: "https://s3/leak.png", key: "leak", status: "active" },
    ];
    mockUpdateRequest.mockResolvedValue({
      success: true,
      data: { ...request, media: savedMedia },
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useMaintenanceEditForm(CUID, MRUID), {
      wrapper,
    });
    await waitFor(() =>
      expect(result.current.form.values.title).toBe("Leaking faucet")
    );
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
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith(
        `/service_requests/${CUID}/${MRUID}`
      )
    );
    // The detail page opens on the saved media, before the refetch lands
    expect(mediaAtNavigation).toEqual(savedMedia);
    expect(mockUpdateRequest).toHaveBeenCalledWith(
      CUID,
      MRUID,
      expect.any(Object),
      [photo]
    );
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:leak-preview");
  });
});

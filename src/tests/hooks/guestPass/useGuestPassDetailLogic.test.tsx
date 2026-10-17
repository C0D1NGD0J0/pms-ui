import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useGuestPassDetailLogic } from "@app/(protectedRoutes)/visitor_requests/[cuid]/[vrid]/hooks/useGuestPassDetailLogic";

const CUID = "client-abc";
const VPUID = "VP12345678AB";

jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return { ...actual, use: jest.fn(() => ({ cuid: CUID, vrid: VPUID })) };
});

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

jest.mock("@services/guestPass", () => ({
  guestPassService: {
    getPass: jest.fn(),
    getMyPasses: jest.fn(),
    revokePass: jest.fn(),
  },
}));

import { guestPassService } from "@services/guestPass";
import { getGuestPassHostName } from "@utils/guestPassHelpers";

const mockGetPass = guestPassService.getPass as jest.Mock;
const mockRevokePass = guestPassService.revokePass as jest.Mock;

// Shape returned by GET /api/v1/guest-passes/:cuid/:vpuid
const apiPass = {
  _id: "6650a1b2c3d4e5f6a7b8c9d0",
  vpuid: VPUID,
  cuid: CUID,
  code: "424242",
  propertyId: { _id: "p1", pid: "PID-001", name: "Maple Court" },
  propertyUnitId: { _id: "u1", puid: "PUID-001", unitNumber: "4B" },
  visitorInfo: { name: "Ada Visitor" },
  createdBy: { _id: "c1", uid: "UID-MGR", fullname: "Mona Manager" },
  hostInfo: { name: "Rita Resident", phone: "+15550100200" },
  revokedReason: "Visitor cancelled",
  status: "revoked",
};

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
  Wrapper.displayName = "QueryWrapper";
  return Wrapper;
}

describe("useGuestPassDetailLogic", () => {
  const params = Promise.resolve({ cuid: CUID, vrid: VPUID });

  beforeEach(() => jest.clearAllMocks());

  it("loads the pass from the single-pass endpoint instead of a list page", async () => {
    mockGetPass.mockResolvedValue({ success: true, data: apiPass });

    const { result } = renderHook(() => useGuestPassDetailLogic({ params }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.pass).not.toBeNull());
    expect(mockGetPass).toHaveBeenCalledWith(CUID, VPUID);
    expect(guestPassService.getMyPasses).not.toHaveBeenCalled();
    expect(result.current.pass?.visitorInfo.name).toBe("Ada Visitor");
    expect(result.current.pass?.revokedReason).toBe("Visitor cancelled");
    expect(getGuestPassHostName(result.current.pass!)).toBe("Rita Resident");
  });

  it("returns no pass when the API reports it as not found", async () => {
    mockGetPass.mockRejectedValue({ response: { status: 404 } });

    const { result } = renderHook(() => useGuestPassDetailLogic({ params }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.pass).toBeNull();
  });

  describe("revoke flow", () => {
    const activePass = {
      ...apiPass,
      status: "active",
      revokedReason: undefined,
    };

    async function renderLoaded() {
      mockGetPass.mockResolvedValue({ success: true, data: activePass });
      mockRevokePass.mockResolvedValue({ success: true, data: apiPass });
      const hook = renderHook(() => useGuestPassDetailLogic({ params }), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => expect(hook.result.current.pass).not.toBeNull());
      return hook;
    }

    it("opens the confirm instead of revoking immediately", async () => {
      const { result } = await renderLoaded();

      act(() => result.current.handleRevoke());

      expect(result.current.isRevokeOpen).toBe(true);
      expect(mockRevokePass).not.toHaveBeenCalled();
    });

    it("sends the reason, closes the confirm and refetches the pass in place", async () => {
      const { result } = await renderLoaded();
      act(() => result.current.handleRevoke());
      mockGetPass.mockResolvedValue({ success: true, data: apiPass });

      act(() => result.current.handleConfirmRevoke("Visitor cancelled"));

      await waitFor(() => expect(result.current.isRevokeOpen).toBe(false));
      expect(mockRevokePass).toHaveBeenCalledWith(
        CUID,
        VPUID,
        "Visitor cancelled"
      );
      await waitFor(() =>
        expect(result.current.pass?.revokedReason).toBe("Visitor cancelled")
      );
      expect(mockPush).not.toHaveBeenCalled();
    });

    it("revokes without a reason when none is given", async () => {
      const { result } = await renderLoaded();
      act(() => result.current.handleRevoke());

      act(() => result.current.handleConfirmRevoke(undefined));

      await waitFor(() => expect(mockRevokePass).toHaveBeenCalled());
      expect(mockRevokePass).toHaveBeenCalledWith(CUID, VPUID, undefined);
    });
  });
});

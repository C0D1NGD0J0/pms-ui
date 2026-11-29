import { renderHook, waitFor } from "@testing-library/react";
import { useAppVersionCheck } from "@hooks/useAppVersionCheck";

const mockConfirm = jest.fn();

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ confirm: mockConfirm }),
}));

const ORIGINAL_ENV = process.env;
const BUILD_VERSION = "abc123";

const mockDeployedVersion = (version: string) => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ version }),
  }) as jest.Mock;
};

const returnToTab = () => document.dispatchEvent(new Event("visibilitychange"));

describe("useAppVersionCheck", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...ORIGINAL_ENV,
      NODE_ENV: "production",
      NEXT_PUBLIC_BUILD_VERSION: BUILD_VERSION,
    };
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  it("offers a reload once when a newer version is deployed", async () => {
    mockDeployedVersion("def456");
    renderHook(() => useAppVersionCheck());

    returnToTab();
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(1));
    expect(mockConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "A new version is available",
        confirmText: "Reload",
      })
    );

    returnToTab();
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(mockConfirm).toHaveBeenCalledTimes(1);
  });

  it("stays quiet when the deployed version matches the bundle", async () => {
    mockDeployedVersion(BUILD_VERSION);
    renderHook(() => useAppVersionCheck());

    returnToTab();
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(mockConfirm).not.toHaveBeenCalled();
  });

  it("checks periodically while the tab stays open", async () => {
    jest.useFakeTimers();
    mockDeployedVersion("def456");
    renderHook(() => useAppVersionCheck());

    jest.advanceTimersByTime(10 * 60 * 1000);
    jest.useRealTimers();
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(1));
  });

  it.each([
    ["the request fails", () => Promise.reject(new Error("offline"))],
    ["the response is not OK", () => Promise.resolve({ ok: false })],
  ])("stays quiet when %s", async (_case, fetchImpl) => {
    global.fetch = jest.fn(fetchImpl) as jest.Mock;
    renderHook(() => useAppVersionCheck());

    returnToTab();
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(mockConfirm).not.toHaveBeenCalled();
  });

  it("does nothing outside production", () => {
    process.env = { ...process.env, NODE_ENV: "development" };
    mockDeployedVersion("def456");
    renderHook(() => useAppVersionCheck());

    returnToTab();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

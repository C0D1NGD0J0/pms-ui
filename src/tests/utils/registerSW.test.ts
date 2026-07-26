import { registerServiceWorker, clearSWCaches } from "@utils/registerSW";

describe("registerServiceWorker", () => {
  const originalServiceWorker = navigator.serviceWorker;
  const originalUserAgent = navigator.userAgent;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "log").mockImplementation();
    jest.spyOn(console, "error").mockImplementation();
  });

  afterEach(() => {
    Object.defineProperty(navigator, "serviceWorker", {
      value: originalServiceWorker,
      configurable: true,
    });
    Object.defineProperty(navigator, "userAgent", {
      value: originalUserAgent,
      configurable: true,
    });
    jest.restoreAllMocks();
  });

  it("does nothing when serviceWorker is not supported", async () => {
    Object.defineProperty(navigator, "serviceWorker", {
      value: undefined,
      configurable: true,
    });

    await registerServiceWorker();

    expect(console.log).not.toHaveBeenCalled();
  });

  it("skips registration on desktop user agents", async () => {
    const mockRegister = jest.fn().mockResolvedValue({ scope: "/" });

    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: mockRegister },
      configurable: true,
    });
    Object.defineProperty(navigator, "userAgent", {
      value:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
      configurable: true,
    });
    Object.defineProperty(navigator, "maxTouchPoints", {
      value: 0,
      configurable: true,
    });

    await registerServiceWorker();

    expect(mockRegister).not.toHaveBeenCalled();
  });

  it("registers sw.js on mobile user agents", async () => {
    const mockRegister = jest.fn().mockResolvedValue({ scope: "/" });

    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: mockRegister },
      configurable: true,
    });
    Object.defineProperty(navigator, "userAgent", {
      value:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
      configurable: true,
    });

    await registerServiceWorker();

    expect(mockRegister).toHaveBeenCalledWith("/sw.js", { scope: "/" });
    expect(console.log).toHaveBeenCalledWith("[SW] Registered:", "/");
  });

  it("registers sw.js on Android user agents", async () => {
    const mockRegister = jest.fn().mockResolvedValue({ scope: "/" });

    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: mockRegister },
      configurable: true,
    });
    Object.defineProperty(navigator, "userAgent", {
      value:
        "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36",
      configurable: true,
    });

    await registerServiceWorker();

    expect(mockRegister).toHaveBeenCalledWith("/sw.js", { scope: "/" });
  });

  it("registers sw.js on iPadOS (Macintosh UA with touch)", async () => {
    const mockRegister = jest.fn().mockResolvedValue({ scope: "/" });

    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: mockRegister },
      configurable: true,
    });
    Object.defineProperty(navigator, "userAgent", {
      value:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15",
      configurable: true,
    });
    Object.defineProperty(navigator, "maxTouchPoints", {
      value: 5,
      configurable: true,
    });

    await registerServiceWorker();

    expect(mockRegister).toHaveBeenCalledWith("/sw.js", { scope: "/" });
  });

  it("logs error when registration fails", async () => {
    const error = new Error("Registration failed");
    const mockRegister = jest.fn().mockRejectedValue(error);

    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: mockRegister },
      configurable: true,
    });
    Object.defineProperty(navigator, "userAgent", {
      value:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
      configurable: true,
    });

    await registerServiceWorker();

    expect(console.error).toHaveBeenCalledWith(
      "[SW] Registration failed:",
      error
    );
  });
});

describe("clearSWCaches", () => {
  const originalCaches = global.caches;

  afterEach(() => {
    Object.defineProperty(global, "caches", {
      value: originalCaches,
      configurable: true,
    });
  });

  it("does nothing when caches API is unavailable", async () => {
    Object.defineProperty(global, "caches", {
      value: undefined,
      configurable: true,
    });

    await expect(clearSWCaches()).resolves.toBeUndefined();
  });

  it("deletes all caches", async () => {
    const mockDelete = jest.fn().mockResolvedValue(true);
    const mockKeys = jest
      .fn()
      .mockResolvedValue(["static-pd-abc123", "api-pd-abc123"]);

    Object.defineProperty(global, "caches", {
      value: { keys: mockKeys, delete: mockDelete },
      configurable: true,
    });

    await clearSWCaches();

    expect(mockKeys).toHaveBeenCalled();
    expect(mockDelete).toHaveBeenCalledWith("static-pd-abc123");
    expect(mockDelete).toHaveBeenCalledWith("api-pd-abc123");
    expect(mockDelete).toHaveBeenCalledTimes(2);
  });

  it("handles empty cache list", async () => {
    const mockDelete = jest.fn();
    const mockKeys = jest.fn().mockResolvedValue([]);

    Object.defineProperty(global, "caches", {
      value: { keys: mockKeys, delete: mockDelete },
      configurable: true,
    });

    await clearSWCaches();

    expect(mockKeys).toHaveBeenCalled();
    expect(mockDelete).not.toHaveBeenCalled();
  });
});

import { registerServiceWorker } from "@utils/registerSW";

describe("registerServiceWorker", () => {
  const originalServiceWorker = navigator.serviceWorker;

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

  it("registers sw.js when serviceWorker is supported", async () => {
    const mockRegister = jest.fn().mockResolvedValue({ scope: "/" });

    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: mockRegister },
      configurable: true,
    });

    await registerServiceWorker();

    expect(mockRegister).toHaveBeenCalledWith("/sw.js", { scope: "/" });
    expect(console.log).toHaveBeenCalledWith("[SW] Registered:", "/");
  });

  it("logs error when registration fails", async () => {
    const error = new Error("Registration failed");
    const mockRegister = jest.fn().mockRejectedValue(error);

    Object.defineProperty(navigator, "serviceWorker", {
      value: { register: mockRegister },
      configurable: true,
    });

    await registerServiceWorker();

    expect(console.error).toHaveBeenCalledWith(
      "[SW] Registration failed:",
      error,
    );
  });
});

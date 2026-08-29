import { useTour } from "@hooks/useTour";
import { TourId } from "@src/tours/types";
import { renderHook } from "@testing-library/react";

const mockStorageHas = jest.fn();
const mockStorageSet = jest.fn();
const mockStorageGet = jest.fn();
const mockStorageRemove = jest.fn();

// Mock the default storage (used for sidebar state)
jest.mock("@utils/storage", () => ({
  __esModule: true,
  default: {
    has: (...args: unknown[]) => mockStorageHas(...args),
    set: (...args: unknown[]) => mockStorageSet(...args),
    get: (...args: unknown[]) => mockStorageGet(...args),
    remove: (...args: unknown[]) => mockStorageRemove(...args),
  },
  StorageManager: jest.fn().mockImplementation(() => ({
    has: (...args: unknown[]) => mockStorageHas(...args),
    set: (...args: unknown[]) => mockStorageSet(...args),
    get: (...args: unknown[]) => mockStorageGet(...args),
    remove: (...args: unknown[]) => mockStorageRemove(...args),
  })),
}));

const mockUseAuth = jest.fn();
jest.mock("@store/auth.store", () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock("@store/tour.store", () => ({
  useTourStore: () => ({
    activeTourId: null,
    setActiveTour: jest.fn(),
  }),
}));

jest.mock("@services/users", () => ({
  userService: {
    completeTour: jest.fn(),
    resetTours: jest.fn(),
  },
}));

// Mock driver.js so it doesn't try to manipulate DOM
jest.mock("driver.js", () => ({
  driver: jest.fn(() => ({
    drive: jest.fn(),
    destroy: jest.fn(),
  })),
}));

describe("useTour", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: {
        uid: "test-uid",
        client: { cuid: "test-cuid", role: "manager" },
      },
    });
    mockStorageHas.mockReturnValue(false);

    // Set desktop viewport
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      value: 1024,
    });
  });

  it("returns isCompleted true when storage key exists", () => {
    mockStorageHas.mockReturnValue(true);

    const { result } = renderHook(() =>
      useTour(TourId.PM_DASHBOARD, { autoStart: false })
    );

    expect(result.current.isCompleted).toBe(true);
  });

  it("returns isCompleted false when storage key does not exist", () => {
    mockStorageHas.mockReturnValue(false);

    const { result } = renderHook(() =>
      useTour(TourId.PM_DASHBOARD, { autoStart: false })
    );

    expect(result.current.isCompleted).toBe(false);
  });

  it("does not auto-start on mobile", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      value: 375,
    });

    const { result } = renderHook(() =>
      useTour(TourId.PM_DASHBOARD, { autoStart: true })
    );

    // Tour should not be active on mobile
    expect(result.current.isActive).toBe(false);
  });

  it("does not start for wrong role (tenant user, PM tour)", () => {
    mockUseAuth.mockReturnValue({
      user: {
        uid: "test-uid",
        client: { cuid: "test-cuid", role: "tenant" },
      },
    });

    const { result } = renderHook(() =>
      useTour(TourId.PM_DASHBOARD, { autoStart: false })
    );

    // startTour should be a no-op for wrong role
    result.current.startTour();
    expect(result.current.isActive).toBe(false);
  });

  it("returns correct tour for staff role", () => {
    mockUseAuth.mockReturnValue({
      user: {
        uid: "test-uid",
        client: { cuid: "test-cuid", role: "staff" },
      },
    });

    const { result } = renderHook(() =>
      useTour(TourId.STAFF_DASHBOARD, { autoStart: false })
    );

    expect(result.current.isCompleted).toBe(false);
  });

  it("returns correct tour for tenant role", () => {
    mockUseAuth.mockReturnValue({
      user: {
        uid: "test-uid",
        client: { cuid: "test-cuid", role: "tenant" },
      },
    });

    const { result } = renderHook(() =>
      useTour(TourId.TENANT_WELCOME, { autoStart: false })
    );

    expect(result.current.isCompleted).toBe(false);
  });

  it("resetTour removes the storage key", () => {
    const { result } = renderHook(() =>
      useTour(TourId.PM_DASHBOARD, { autoStart: false })
    );

    result.current.resetTour();

    expect(mockStorageRemove).toHaveBeenCalledWith(
      expect.stringContaining("tour:pm-dashboard:v1:completed")
    );
  });

  it("returns no-op when tourId is not in registry", () => {
    const { result } = renderHook(() =>
      useTour("nonexistent" as TourId, { autoStart: false })
    );

    expect(result.current.isCompleted).toBe(true);
    expect(result.current.isActive).toBe(false);
  });

  it("provides startTour function", () => {
    const { result } = renderHook(() =>
      useTour(TourId.PM_DASHBOARD, { autoStart: false })
    );

    expect(typeof result.current.startTour).toBe("function");
  });
});

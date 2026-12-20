import { renderHook, act } from "@testing-library/react";

// Mock notification service
jest.mock("@services/notification", () => ({
  notificationService: {
    subscribePush: jest.fn().mockResolvedValue({ success: true }),
    unsubscribePush: jest.fn().mockResolvedValue({ success: true }),
  },
}));

import { notificationService } from "@services/notification";

// Mock auth store
const mockCuid = "test-cuid-123";
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({
    client: { cuid: mockCuid },
  }),
}));

// Mock VAPID key
const MOCK_VAPID_KEY = "BNx8v-test-vapid-public-key";
process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = MOCK_VAPID_KEY;

import {
  usePushNotifications,
  vapidKeyToBytes,
} from "@hooks/usePushNotifications";

// Browser API mocks
const mockSubscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
  toJSON: () => ({
    endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
    keys: { p256dh: "test-key", auth: "test-auth" },
  }),
  unsubscribe: jest.fn().mockResolvedValue(true),
};

const mockPushManager = {
  getSubscription: jest.fn().mockResolvedValue(null),
  subscribe: jest.fn().mockResolvedValue(mockSubscription),
};

const mockRegistration = {
  pushManager: mockPushManager,
};

describe("vapidKeyToBytes", () => {
  it("decodes base64url (with - and _, no padding) to bytes", () => {
    // 0xfb 0xff 0xbf encodes to "-_-_" in base64url
    expect(Array.from(vapidKeyToBytes("-_-_"))).toEqual([0xfb, 0xff, 0xbf]);
  });

  it("restores missing padding", () => {
    expect(Array.from(vapidKeyToBytes("AQI"))).toEqual([1, 2]);
  });
});

describe("usePushNotifications", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    Object.defineProperty(navigator, "serviceWorker", {
      value: { ready: Promise.resolve(mockRegistration) },
      writable: true,
      configurable: true,
    });

    Object.defineProperty(window, "PushManager", {
      value: class {},
      writable: true,
      configurable: true,
    });

    Object.defineProperty(window, "Notification", {
      value: {
        permission: "default",
        requestPermission: jest.fn().mockResolvedValue("granted"),
      },
      writable: true,
      configurable: true,
    });

    mockPushManager.getSubscription.mockResolvedValue(null);
  });

  it("should report not supported when PushManager is missing", () => {
    const original = window.PushManager;
    delete (window as unknown as { PushManager?: unknown }).PushManager;

    const { result } = renderHook(() => usePushNotifications());
    expect(result.current.isSupported).toBe(false);

    Object.defineProperty(window, "PushManager", {
      value: original,
      writable: true,
      configurable: true,
    });
  });

  it("should detect existing subscription on mount", async () => {
    mockPushManager.getSubscription.mockResolvedValue(mockSubscription);

    const { result } = renderHook(() => usePushNotifications());

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.isSubscribed).toBe(true);
  });

  it("should subscribe via notificationService", async () => {
    const { result } = renderHook(() => usePushNotifications());

    await act(async () => {
      await result.current.subscribe();
    });

    expect(window.Notification.requestPermission).toHaveBeenCalled();
    expect(mockPushManager.subscribe).toHaveBeenCalledWith(
      expect.objectContaining({ userVisibleOnly: true })
    );
    expect(notificationService.subscribePush).toHaveBeenCalledWith(
      mockCuid,
      mockSubscription.toJSON()
    );
    expect(result.current.isSubscribed).toBe(true);
  });

  it("should pass the VAPID key to the browser as raw bytes", async () => {
    const { result } = renderHook(() => usePushNotifications());

    await act(async () => {
      await result.current.subscribe();
    });

    const [{ applicationServerKey }] = mockPushManager.subscribe.mock.calls[0];
    expect(applicationServerKey).toBeInstanceOf(Uint8Array);
  });

  it("should not subscribe when permission denied", async () => {
    (window.Notification.requestPermission as jest.Mock).mockResolvedValue(
      "denied"
    );

    const { result } = renderHook(() => usePushNotifications());

    await act(async () => {
      await result.current.subscribe();
    });

    expect(mockPushManager.subscribe).not.toHaveBeenCalled();
    expect(result.current.isSubscribed).toBe(false);
  });

  it("should unsubscribe via notificationService", async () => {
    mockPushManager.getSubscription.mockResolvedValue(mockSubscription);

    const { result } = renderHook(() => usePushNotifications());

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    await act(async () => {
      await result.current.unsubscribe();
    });

    expect(notificationService.unsubscribePush).toHaveBeenCalledWith(
      mockCuid,
      mockSubscription.endpoint
    );
    expect(mockSubscription.unsubscribe).toHaveBeenCalled();
    expect(result.current.isSubscribed).toBe(false);
  });
});

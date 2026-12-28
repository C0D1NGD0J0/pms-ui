/**
 * SSE notification store tests
 *
 * Covers the three bugs fixed in the SSE hardening work:
 *   1. Duplicate events on reconnect (dedup by nuid)
 *   2. Announcements stream onerror reconnects properly
 *   3. attemptReconnection handles the "announcements" stream type
 *
 * Note: setupPersonalStream / setupAnnouncementsStream / attemptReconnection are
 * internal store actions; they are exercised here via initializeConnection and
 * the onerror callbacks that the store attaches to the EventSource instances.
 */

import { renderHook, act } from "@testing-library/react";

// ── EventSource global stub ───────────────────────────────────────────────────
// jsdom does not implement EventSource, so we provide a minimal stand-in.

const CLOSED = 2;
const CONNECTING = 0;

class MockEventSource {
  listeners: Map<string, (ev: any) => void> = new Map();
  onerror: ((ev?: any) => void) | null = null;
  onopen: ((ev?: any) => void) | null = null;
  readyState: number = CONNECTING;
  static CLOSED = CLOSED;
  static CONNECTING = CONNECTING;
  static OPEN = 1;

  addEventListener(type: string, handler: (ev: any) => void) {
    this.listeners.set(type, handler);
  }

  /** Fire a named event with JSON-serialised data. */
  dispatch(type: string, data: unknown) {
    const handler = this.listeners.get(type);
    if (handler) handler({ data: JSON.stringify(data) });
  }

  close() {
    this.readyState = CLOSED;
  }
}

// Set on the global so the store's `EventSource.CLOSED` reference resolves.
(global as any).EventSource = MockEventSource;

// ── Service mock ──────────────────────────────────────────────────────────────

let mockPersonalSource: MockEventSource;
let mockAnnouncementsSource: MockEventSource;

jest.mock("@services/notification", () => ({
  notificationService: {
    createPersonalNotificationsStream: jest.fn(() => mockPersonalSource),
    createAnnouncementsStream: jest.fn(() => mockAnnouncementsSource),
    markAsRead: jest.fn().mockResolvedValue({}),
    markAllAsRead: jest.fn().mockResolvedValue({}),
  },
}));

jest.mock("@services/events/eventSystem", () => ({
  EventTypes: {
    PAYMENT_UPDATED: "PAYMENT_UPDATED",
    MAINTENANCE_UPDATED: "MAINTENANCE_UPDATED",
    GET_CURRENT_USER: "GET_CURRENT_USER",
    LEASE_UPDATED: "LEASE_UPDATED",
    PAYMENT_METHOD_UPDATED: "PAYMENT_METHOD_UPDATED",
    INSPECTION_UPDATED: "INSPECTION_UPDATED",
    METRICS_UPDATED: "METRICS_UPDATED",
    REPORT_READY: "REPORT_READY",
    IDENTITY_VERIFIED: "IDENTITY_VERIFIED",
    IDENTITY_UPDATED: "IDENTITY_UPDATED",
    GUEST_PASS_UPDATED: "GUEST_PASS_UPDATED",
    INVITATION_UPDATED: "INVITATION_UPDATED",
  },
  events: { publish: jest.fn() },
}));

// ── Imports ───────────────────────────────────────────────────────────────────

import {
  useSSENotificationActions,
  useSSENotifications,
} from "@store/sseNotification.store";

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeNotification(
  nuid: string,
  overrides: Record<string, unknown> = {}
) {
  return {
    id: nuid,
    nuid,
    title: "Test",
    message: "Test message",
    type: "system" as const,
    priority: "medium" as const,
    isRead: false,
    createdAt: new Date().toISOString(),
    recipientType: "individual" as const,
    ...overrides,
  };
}

/** Call initializeConnection and return the store hooks. */
function setupStreams(cuid = "cuid-1") {
  const state = renderHook(() => useSSENotifications());
  const actions = renderHook(() => useSSENotificationActions());

  act(() => {
    actions.result.current.initializeConnection(cuid);
  });

  return { state: state.result, actions: actions.result };
}

// ── Setup ─────────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();

  // Fresh EventSource instances so each test gets clean handler registrations.
  mockPersonalSource = new MockEventSource();
  mockAnnouncementsSource = new MockEventSource();

  // Reset store state between tests.
  const { result } = renderHook(() => useSSENotificationActions());
  act(() => {
    result.current.disconnectStreams();
  });
});

// ── resource-event contract → domain events ──────────────────────────────────

describe("resource-event publishes domain events per the SSE contract", () => {
  const { events } = jest.requireMock("@services/events/eventSystem");
  const publishCalls = () => (events.publish as jest.Mock).mock.calls;
  const publishedTypes = () => publishCalls().map(([type]) => type);

  it.each([
    ["maintenance", "updated", ["MAINTENANCE_UPDATED"]],
    ["inspection", "report-ready", ["INSPECTION_UPDATED"]],
    ["lease", "status-changed", ["LEASE_UPDATED"]],
    ["invoice", "document-attached", ["PAYMENT_UPDATED"]],
    ["payment", "payment-method-updated", ["PAYMENT_METHOD_UPDATED"]],
    ["report", "ready", ["REPORT_READY"]],
    ["guestPass", "created", ["GUEST_PASS_UPDATED"]],
    ["invitation", "sent", ["INVITATION_UPDATED"]],
    ["invitation", "emailFailed", ["INVITATION_UPDATED"]],
    ["identity", "verified", ["IDENTITY_VERIFIED", "GET_CURRENT_USER"]],
    ["identity", "requires_input", ["IDENTITY_UPDATED"]],
    ["identity", "processing", ["IDENTITY_UPDATED"]],
    ["payout", "verified", ["GET_CURRENT_USER"]],
    ["clientSettings", "tenant-features-updated", ["GET_CURRENT_USER"]],
  ])("personal stream: %s/%s → %j", (resource, action, expected) => {
    setupStreams();
    act(() => {
      mockPersonalSource.dispatch("resource-event", { resource, action });
    });
    expect(publishedTypes()).toEqual(expected);
  });

  it("announcement stream uses the same map (e.g. guest pass broadcast to managers)", () => {
    setupStreams();
    act(() => {
      mockAnnouncementsSource.dispatch("resource-event", {
        resource: "guestPass",
        action: "created",
        resourceUId: "vp-1",
      });
    });
    expect(publishedTypes()).toEqual(["GUEST_PASS_UPDATED"]);
  });

  it("passes the payload through, except GET_CURRENT_USER which gets null", () => {
    setupStreams();
    const payload = { resource: "identity", action: "verified", cuid: "c-1" };
    act(() => {
      mockPersonalSource.dispatch("resource-event", payload);
    });
    expect(publishCalls()).toEqual([
      ["IDENTITY_VERIFIED", payload],
      ["GET_CURRENT_USER", null],
    ]);
  });

  it("subscription keeps its own handling and opens the payment modal", () => {
    const { state } = setupStreams();
    act(() => {
      mockPersonalSource.dispatch("resource-event", {
        resource: "subscription",
        action: "REFETCH_CURRENT_USER",
        eventType: "subscription_activated",
        message: "Welcome",
      });
    });
    expect(publishCalls()).toEqual([["GET_CURRENT_USER", null]]);
    expect(state.current.subscriptionInfo).toMatchObject({
      showPaymentModal: true,
      paymentStatus: "success",
    });
  });

  it("warns about unknown resources instead of dropping them silently", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    setupStreams();
    act(() => {
      mockPersonalSource.dispatch("resource-event", {
        resource: "somethingNew",
        action: "x",
      });
    });
    expect(events.publish).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("somethingNew"));
    warn.mockRestore();
  });

  it("malformed payloads are ignored without throwing", () => {
    setupStreams();
    const handler = mockPersonalSource.listeners.get("resource-event")!;
    expect(() => handler({ data: "not-json" })).not.toThrow();
    expect(events.publish).not.toHaveBeenCalled();
  });
});

// ── Fix 1 — Dedup by nuid on personal stream ──────────────────────────────────

describe("my-notifications deduplication", () => {
  it("isInitial=true replaces the entire notification list", () => {
    const { state } = setupStreams();

    act(() => {
      mockPersonalSource.dispatch("my-notifications", {
        isInitial: true,
        notifications: [makeNotification("n-1"), makeNotification("n-2")],
      });
    });

    expect(state.current.notifications).toHaveLength(2);
    expect(state.current.notifications.map((n) => n.nuid)).toEqual([
      "n-1",
      "n-2",
    ]);
  });

  it("isInitial=false prepends only notifications whose nuid is not already in state", () => {
    const { state } = setupStreams();

    // Seed the store with an existing notification via an initial event.
    act(() => {
      mockPersonalSource.dispatch("my-notifications", {
        isInitial: true,
        notifications: [makeNotification("existing-1")],
      });
    });

    expect(state.current.notifications).toHaveLength(1);

    // Incoming payload: one duplicate + one fresh.
    act(() => {
      mockPersonalSource.dispatch("my-notifications", {
        isInitial: false,
        notifications: [
          makeNotification("existing-1"), // duplicate — must be filtered
          makeNotification("new-1"), // fresh — must be prepended
        ],
      });
    });

    expect(state.current.notifications).toHaveLength(2);
    expect(state.current.notifications.map((n) => n.nuid)).toEqual([
      "new-1",
      "existing-1",
    ]);
  });

  it("isInitial=false with an all-duplicate payload does not grow the list", () => {
    const { state } = setupStreams();

    act(() => {
      mockPersonalSource.dispatch("my-notifications", {
        isInitial: true,
        notifications: [makeNotification("n-1"), makeNotification("n-2")],
      });
    });

    act(() => {
      mockPersonalSource.dispatch("my-notifications", {
        isInitial: false,
        notifications: [makeNotification("n-1"), makeNotification("n-2")],
      });
    });

    expect(state.current.notifications).toHaveLength(2);
  });
});

// ── Fix 1 — Dedup by nuid on announcements stream ────────────────────────────

describe("announcements deduplication", () => {
  it("isInitial=true replaces the entire announcements list", () => {
    const { state } = setupStreams();

    act(() => {
      mockAnnouncementsSource.dispatch("announcements", {
        isInitial: true,
        notifications: [makeNotification("a-1"), makeNotification("a-2")],
      });
    });

    expect(state.current.announcements).toHaveLength(2);
  });

  it("isInitial=false prepends only new announcements", () => {
    const { state } = setupStreams();

    act(() => {
      mockAnnouncementsSource.dispatch("announcements", {
        isInitial: true,
        notifications: [makeNotification("a-existing")],
      });
    });

    act(() => {
      mockAnnouncementsSource.dispatch("announcements", {
        isInitial: false,
        notifications: [
          makeNotification("a-existing"), // duplicate
          makeNotification("a-new"), // fresh
        ],
      });
    });

    expect(state.current.announcements).toHaveLength(2);
    expect(state.current.announcements.map((n) => n.nuid)).toEqual([
      "a-new",
      "a-existing",
    ]);
  });
});

// ── Fix 2 — Announcements onerror triggers reconnection ──────────────────────

describe("announcements stream onerror", () => {
  it("onerror handler is registered on the announcements EventSource", () => {
    setupStreams();
    expect(mockAnnouncementsSource.onerror).not.toBeNull();
  });

  it("transitions to connecting and increments reconnectAttempts when the connection closes", () => {
    const { state } = setupStreams();

    act(() => {
      mockAnnouncementsSource.readyState = CLOSED;
      mockAnnouncementsSource.onerror?.();
    });

    expect(state.current.connectionStatus).toBe("connecting");
    expect(state.current.reconnectAttempts).toBe(1);
  });

  it("does NOT increment reconnectAttempts when the EventSource is not closed (transient error)", () => {
    const { state } = setupStreams();

    act(() => {
      // readyState stays CONNECTING (0) — not a closed-connection event.
      mockAnnouncementsSource.onerror?.();
    });

    expect(state.current.reconnectAttempts).toBe(0);
  });
});

// ── Fix 3 — Error state is surfaced after max retries ────────────────────────

describe("connectionStatus reaches 'error' after exhausting reconnect attempts", () => {
  it("hasError becomes true after maxReconnectAttempts failures on announcements stream", () => {
    const { state } = setupStreams();

    // Fire onerror more times than maxReconnectAttempts (default 5).
    for (let i = 0; i < 6; i++) {
      act(() => {
        mockAnnouncementsSource.readyState = CLOSED;
        mockAnnouncementsSource.onerror?.();
      });
    }

    expect(state.current.hasError).toBe(true);
    expect(state.current.error).toBe("Max reconnection attempts reached");
  });

  it("hasError becomes true after maxReconnectAttempts failures on personal stream", () => {
    const { state } = setupStreams();

    for (let i = 0; i < 6; i++) {
      act(() => {
        mockPersonalSource.readyState = CLOSED;
        mockPersonalSource.onerror?.();
      });
    }

    expect(state.current.hasError).toBe(true);
  });

  it("reconnect resets the error state", () => {
    const { state, actions } = setupStreams();

    // Drive to error state
    for (let i = 0; i < 6; i++) {
      act(() => {
        mockAnnouncementsSource.readyState = CLOSED;
        mockAnnouncementsSource.onerror?.();
      });
    }

    expect(state.current.hasError).toBe(true);

    // Reset fresh sources so reconnect can wire up new listeners
    mockPersonalSource = new MockEventSource();
    mockAnnouncementsSource = new MockEventSource();

    act(() => {
      actions.current.reconnect("cuid-1");
    });

    expect(state.current.reconnectAttempts).toBe(0);
    expect(state.current.hasError).toBe(false);
  });
});

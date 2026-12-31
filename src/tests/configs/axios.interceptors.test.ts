import axiosService from "@configs/axios";
import MockAdapter from "axios-mock-adapter";
import { EventTypes, events } from "@services/events";

jest.mock("@sentry/nextjs", () => ({ addBreadcrumb: jest.fn() }));
jest.mock("@services/events", () => ({
  events: { publish: jest.fn(), getSubscriberCount: jest.fn(() => 0) },
  EventTypes: {
    AUTH_FAILURE: "AUTH_FAILURE",
    SESSION_EXPIRED: "SESSION_EXPIRED",
    TOKEN_REFRESHED: "TOKEN_REFRESHED",
    RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED",
  },
}));

const REFRESH_URL = "/api/v1/auth/refresh_token";

const sentIdempotencyKeys = (mock: MockAdapter, url: string) =>
  mock.history.post
    .filter((request) => request.url === url)
    .map((request) => request.headers?.["idempotency-key"]);

describe("axios interceptors", () => {
  let mock: MockAdapter;

  beforeEach(() => {
    sessionStorage.clear();
    jest.clearAllMocks();
    mock = new MockAdapter(axiosService.axios);
  });

  afterEach(() => {
    mock.restore();
  });

  it("reuses the same Idempotency-Key on retry until the request succeeds", async () => {
    const url = "/api/v1/leases/c1";
    mock.onPost(url).replyOnce(500).onPost(url).replyOnce(200, { ok: true });

    await expect(
      axiosService.post(url, {}, { formId: "create-lease" })
    ).rejects.toMatchObject({ response: { status: 500 } });
    await axiosService.post(url, {}, { formId: "create-lease" });

    const [firstKey, retryKey] = sentIdempotencyKeys(mock, url);
    expect(firstKey).toEqual(expect.any(String));
    expect(retryKey).toBe(firstKey);
  });

  it("issues a fresh Idempotency-Key after a successful response", async () => {
    const url = "/api/v1/invites/c1";
    mock.onPost(url).reply(200, { ok: true });

    await axiosService.post(url, {}, { formId: "send-invitation" });
    await axiosService.post(url, {}, { formId: "send-invitation" });

    const [firstKey, nextKey] = sentIdempotencyKeys(mock, url);
    expect(firstKey).toEqual(expect.any(String));
    expect(nextKey).toEqual(expect.any(String));
    expect(nextKey).not.toBe(firstKey);
  });

  it("rejects a concurrent double submit with the same formId client-side", async () => {
    const url = "/api/v1/payments/c1";
    mock.onPost(url).reply(200, { ok: true });

    const [first, second] = await Promise.allSettled([
      axiosService.post(url, {}, { formId: "create-payment" }),
      axiosService.post(url, {}, { formId: "create-payment" }),
    ]);

    expect(first.status).toBe("fulfilled");
    expect(second).toMatchObject({
      status: "rejected",
      reason: new Error("Request already in progress"),
    });
    expect(sentIdempotencyKeys(mock, url)).toHaveLength(1);
  });

  it("refreshes the token once on 401 and replays the original request with the same key", async () => {
    const url = "/api/v1/properties/c1";
    mock.onPost(url).replyOnce(401).onPost(url).replyOnce(200, { id: "p1" });
    mock.onPost(REFRESH_URL).reply(200, { success: true });

    const result = await axiosService.post(
      url,
      {},
      { formId: "create-property" }
    );

    expect(result).toEqual({ id: "p1" });
    expect(sentIdempotencyKeys(mock, REFRESH_URL)).toHaveLength(1);
    const [originalKey, replayKey] = sentIdempotencyKeys(mock, url);
    expect(replayKey).toBe(originalKey);
    expect(events.publish).toHaveBeenCalledWith(
      EventTypes.TOKEN_REFRESHED,
      expect.any(Object)
    );
  });

  it("shares a single refresh across concurrent 401s", async () => {
    mock.onGet("/api/v1/a").replyOnce(401).onGet("/api/v1/a").reply(200, "a");
    mock.onGet("/api/v1/b").replyOnce(401).onGet("/api/v1/b").reply(200, "b");
    mock.onPost(REFRESH_URL).reply(200, { success: true });

    const results = await Promise.all([
      axiosService.get("/api/v1/a"),
      axiosService.get("/api/v1/b"),
    ]);

    expect(results).toEqual(["a", "b"]);
    expect(sentIdempotencyKeys(mock, REFRESH_URL)).toHaveLength(1);
  });

  describe("when the token refresh fails", () => {
    const url = "/api/v1/leases/c1";

    beforeEach(() => {
      jest.useFakeTimers();
      sessionStorage.setItem("auth-storage", "{}");
      mock.onPost(url).reply(401);
      mock.onPost(REFRESH_URL).reply(401);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("keeps the page and asks the user to sign in again when the app is listening", async () => {
      jest.mocked(events.getSubscriberCount).mockReturnValue(1);

      await expect(axiosService.post(url, {})).rejects.toBeDefined();

      expect(events.publish).toHaveBeenCalledWith(
        EventTypes.SESSION_EXPIRED,
        null
      );
      expect(events.publish).not.toHaveBeenCalledWith(
        EventTypes.AUTH_FAILURE,
        expect.anything()
      );
      expect(sessionStorage.getItem("auth-storage")).toBe("{}");
    });

    it("signs out when nothing is listening for an expired session", async () => {
      jest.mocked(events.getSubscriberCount).mockReturnValue(0);

      await expect(axiosService.post(url, {})).rejects.toBeDefined();

      expect(events.publish).toHaveBeenCalledWith(EventTypes.AUTH_FAILURE, {
        reason: "token_refresh_failed",
      });
      expect(sessionStorage.getItem("auth-storage")).toBeNull();
    });
  });
});

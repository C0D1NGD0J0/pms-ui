import { EventTypes, events } from "@services/events/eventSystem";

describe("EventSystem", () => {
  beforeEach(() => {
    // Clear all handlers before each test to ensure clean state
    events.clearAllHandlers();
  });

  describe("subscribe", () => {
    it("should return unsubscribe function that removes handler", () => {
      const handler = jest.fn();
      const unsubscribe = events.subscribe(EventTypes.SESSION_EXPIRED, handler);

      expect(events.getSubscriberCount(EventTypes.SESSION_EXPIRED)).toBe(1);

      unsubscribe();

      expect(events.getSubscriberCount(EventTypes.SESSION_EXPIRED)).toBe(0);
    });

    it("should handle unsubscribe being called multiple times", () => {
      const handler = jest.fn();
      const unsubscribe = events.subscribe(EventTypes.LOGOUT, handler);

      unsubscribe();
      unsubscribe(); // Should not throw error

      expect(events.getSubscriberCount(EventTypes.LOGOUT)).toBe(0);
    });
  });

  describe("publish", () => {
    it("should call all subscribed handlers", () => {
      const handler1 = jest.fn();
      const handler2 = jest.fn();
      const handler3 = jest.fn();

      events.subscribe(EventTypes.ACCOUNT_SWITCHED, handler1);
      events.subscribe(EventTypes.ACCOUNT_SWITCHED, handler2);
      events.subscribe(EventTypes.ACCOUNT_SWITCHED, handler3);

      events.publish(EventTypes.ACCOUNT_SWITCHED, { accountId: "new-account" });

      expect(handler1).toHaveBeenCalledWith({ accountId: "new-account" });
      expect(handler2).toHaveBeenCalledWith({ accountId: "new-account" });
      expect(handler3).toHaveBeenCalledWith({ accountId: "new-account" });
    });

    it("should not call handlers for different events", () => {
      const loginHandler = jest.fn();
      const logoutHandler = jest.fn();

      events.subscribe(EventTypes.LOGIN_SUCCESS, loginHandler);
      events.subscribe(EventTypes.LOGOUT, logoutHandler);

      events.publish(EventTypes.LOGIN_SUCCESS, {});

      expect(loginHandler).toHaveBeenCalledTimes(1);
      expect(logoutHandler).not.toHaveBeenCalled();
    });

    it("should handle publishing event with no subscribers", () => {
      expect(() => {
        events.publish(EventTypes.RATE_LIMIT_EXCEEDED, { retryAfter: 60 });
      }).not.toThrow();
    });

    it("should catch and log handler errors without breaking other handlers", () => {
      const errorHandler = jest.fn(() => {
        throw new Error("Handler error");
      });
      const successHandler = jest.fn();

      const consoleSpy = jest.spyOn(console, "error").mockImplementation();

      events.subscribe(EventTypes.TEST_EVENT, errorHandler);
      events.subscribe(EventTypes.TEST_EVENT, successHandler);

      events.publish(EventTypes.TEST_EVENT, {});

      expect(errorHandler).toHaveBeenCalled();
      expect(successHandler).toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining("Error in event handler"),
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });
  });

  describe("subscribeComponent", () => {
    it("should allow unsubscribe through returned function", () => {
      const component = {};
      const handler = jest.fn();

      const unsubscribe = events.subscribeComponent(
        component,
        EventTypes.SESSION_EXPIRED,
        handler
      );

      expect(events.getSubscriberCount(EventTypes.SESSION_EXPIRED)).toBe(1);

      unsubscribe();

      expect(events.getSubscriberCount(EventTypes.SESSION_EXPIRED)).toBe(0);
    });

    it("should receive published events", () => {
      const component = {};
      const handler = jest.fn();

      events.subscribeComponent(component, EventTypes.TOKEN_REFRESHED, handler);

      events.publish(EventTypes.TOKEN_REFRESHED, { token: "new-token" });

      expect(handler).toHaveBeenCalledWith({ token: "new-token" });
    });
  });

  describe("getSubscriberCount", () => {
    it("should update count after unsubscribe", () => {
      const handler1 = jest.fn();
      const handler2 = jest.fn();

      const unsub1 = events.subscribe(EventTypes.GET_CURRENT_USER, handler1);
      events.subscribe(EventTypes.GET_CURRENT_USER, handler2);

      expect(events.getSubscriberCount(EventTypes.GET_CURRENT_USER)).toBe(2);

      unsub1();

      expect(events.getSubscriberCount(EventTypes.GET_CURRENT_USER)).toBe(1);
    });
  });
});

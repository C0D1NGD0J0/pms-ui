import axios from "@configs/axios";
import { NotificationService } from "@services/notification";
import { NotificationFilters } from "@interfaces/notification.interface";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Mock EventSource
class MockEventSource {
  url: string;
  withCredentials: boolean;
  onmessage: ((event: any) => void) | null = null;
  onerror: ((event: any) => void) | null = null;
  onopen: ((event: any) => void) | null = null;
  readyState: number = 0;

  constructor(url: string, options?: { withCredentials?: boolean }) {
    this.url = url;
    this.withCredentials = options?.withCredentials || false;
  }

  close() {
    this.readyState = 2;
  }
}

global.EventSource = MockEventSource as any;

describe("NotificationService", () => {
  let service: NotificationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new NotificationService();
  });

  describe("markAsRead", () => {
    it("should throw error when marking notification as read fails", async () => {
      const mockError = new Error("Failed to mark as read");
      mockedAxios.patch.mockRejectedValue(mockError);

      await expect(
        service.markAsRead("client-123", "notif-123")
      ).rejects.toThrow("Failed to mark as read");

      expect(mockedAxios.patch).toHaveBeenCalledWith(
        expect.stringContaining(
          "/api/v1/notifications/client-123/mark-read/notif-123"
        ),
        {},
        expect.objectContaining({ withCredentials: true })
      );
    });
  });

  describe("createPersonalNotificationsStream", () => {
    it("should create EventSource for personal notifications without filters", () => {
      const eventSource =
        service.createPersonalNotificationsStream("client-123");

      expect(eventSource).toBeInstanceOf(MockEventSource);
      expect(eventSource.url).toContain(
        "/api/v1/notifications/client-123/my-notifications/stream"
      );
      expect((eventSource as MockEventSource).withCredentials).toBe(true);
    });

    it("should handle multiple filter parameters", () => {
      const filters: NotificationFilters = {
        limit: 50,
        isRead: true,
        type: "announcement",
      };

      const eventSource = service.createPersonalNotificationsStream(
        "client-456",
        filters
      );

      expect(eventSource.url).toContain("limit=50");
      expect(eventSource.url).toContain("isRead=true");
      expect(eventSource.url).toContain("type=announcement");
      expect(eventSource.url).toContain("/client-456/my-notifications/stream");
    });

    it("should skip undefined filter values", () => {
      const filters: NotificationFilters = {
        limit: 10,
        isRead: undefined,
      };

      const eventSource = service.createPersonalNotificationsStream(
        "client-123",
        filters
      );

      expect(eventSource.url).toContain("limit=10");
      expect(eventSource.url).not.toContain("isRead");
    });
  });

  describe("createAnnouncementsStream", () => {
    it("should create EventSource for announcements without filters", () => {
      const eventSource = service.createAnnouncementsStream("client-123");

      expect(eventSource).toBeInstanceOf(MockEventSource);
      expect(eventSource.url).toContain(
        "/api/v1/notifications/client-123/announcements/stream"
      );
      expect((eventSource as MockEventSource).withCredentials).toBe(true);
    });

    it("should handle multiple filter parameters for announcements", () => {
      const filters: NotificationFilters = {
        limit: 25,
        isRead: false,
        type: "system",
      };

      const eventSource = service.createAnnouncementsStream(
        "client-789",
        filters
      );

      expect(eventSource.url).toContain("limit=25");
      expect(eventSource.url).toContain("isRead=false");
      expect(eventSource.url).toContain("type=system");
      expect(eventSource.url).toContain("/client-789/announcements/stream");
    });
  });

  describe("URL construction", () => {
    it("should properly encode filter values in URL", () => {
      const filters: NotificationFilters = {
        type: "system update",
      };

      const eventSource = service.createPersonalNotificationsStream(
        "client-123",
        filters
      );

      // URLSearchParams should properly encode the space
      expect(eventSource.url).toContain("type=system+update");
    });
  });
});

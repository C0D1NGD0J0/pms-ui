import axios from "@configs/axios";
import { subscriptionService } from "@services/subscription";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("SubscriptionService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("manageSeats", () => {
    it("should successfully purchase additional seats", async () => {
      const mockResponse = {
        data: {
          success: true,
          data: {
            seats: {
              additional: 5,
              additionalCost: 5000,
            },
            resourceTracker: {
              seatCount: 15,
            },
            totalMonthlyPrice: 9900,
            billingInterval: "monthly" as const,
            paymentGateway: {
              seatItemId: "item_123",
            },
          },
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await subscriptionService.manageSeats("test-cuid", 5);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/subscriptions/test-cuid/seats",
        { seatDelta: 5 },
        { formId: "manage_seats" }
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should successfully remove seats", async () => {
      const mockResponse = {
        data: {
          success: true,
          data: {
            seats: {
              additional: 0,
              additionalCost: 0,
            },
            resourceTracker: {
              seatCount: 10,
            },
            totalMonthlyPrice: 4900,
            billingInterval: "monthly" as const,
            paymentGateway: {
              seatItemId: "item_123",
            },
          },
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await subscriptionService.manageSeats("test-cuid", -3);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/subscriptions/test-cuid/seats",
        { seatDelta: -3 },
        { formId: "manage_seats" }
      );
      expect(result).toEqual(mockResponse.data);
    });

    it("should handle errors when managing seats fails", async () => {
      const mockError = new Error("Insufficient seats available");
      mockedAxios.post.mockRejectedValue(mockError);

      await expect(
        subscriptionService.manageSeats("test-cuid", 100)
      ).rejects.toThrow("Insufficient seats available");

      expect(console.error).toHaveBeenCalledWith(
        "Error managing seats:",
        mockError
      );
    });
  });
});

import axiosService from "@configs/axios";
import MockAdapter from "axios-mock-adapter";
import { renderHook, act } from "@testing-library/react";
import { usePhoneVerification } from "@hooks/usePhoneVerification";

const mockOpenNotification = jest.fn();
const mockInvalidateQueries = jest.fn();
jest.mock("@tanstack/react-query", () => ({
  ...jest.requireActual("@tanstack/react-query"),
  useQueryClient: () => ({ invalidateQueries: mockInvalidateQueries }),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: jest.fn(() => ({
    openNotification: mockOpenNotification,
  })),
}));

describe("usePhoneVerification", () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(axiosService.getInstance());
    jest.clearAllMocks();
  });

  afterEach(() => {
    mock.restore();
  });

  it("should send OTP successfully for valid E.164 number", async () => {
    mock.onPost("/api/v1/users/test-cuid/verify-phone").reply(200, {
      success: true,
      twilioSid: "VA123",
    });

    const { result } = renderHook(() =>
      usePhoneVerification({ cuid: "test-cuid" })
    );

    let success: boolean | undefined;
    await act(async () => {
      success = await result.current.sendOTP("+14168910877");
    });

    expect(success).toBe(true);
    expect(result.current.isModalOpen).toBe(true);
    expect(result.current.phone).toBe("+14168910877");
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "success",
      "Code Sent",
      expect.any(String)
    );
  });

  it("should reject invalid phone numbers before API call", async () => {
    const { result } = renderHook(() =>
      usePhoneVerification({ cuid: "test-cuid" })
    );

    let success: boolean | undefined;
    await act(async () => {
      success = await result.current.sendOTP("12345");
    });

    expect(success).toBe(false);
    expect(result.current.isModalOpen).toBe(false);
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "error",
      "Invalid Phone Number",
      expect.any(String)
    );
  });

  it("should auto-prepend + for numbers starting with country code", async () => {
    mock.onPost("/api/v1/users/test-cuid/verify-phone").reply(200, {
      success: true,
      twilioSid: "VA456",
    });

    const { result } = renderHook(() =>
      usePhoneVerification({ cuid: "test-cuid" })
    );

    await act(async () => {
      await result.current.sendOTP("14168910877");
    });

    expect(result.current.phone).toBe("+14168910877");
  });

  it("should verify OTP successfully", async () => {
    const onVerified = jest.fn();

    mock.onPost("/api/v1/users/test-cuid/verify-phone").reply(200, {
      success: true,
      twilioSid: "VA789",
    });
    mock.onPost("/api/v1/users/test-cuid/confirm-otp").reply(200, {
      success: true,
      data: true,
    });

    const { result } = renderHook(() =>
      usePhoneVerification({ cuid: "test-cuid", onVerified })
    );

    // First send OTP
    await act(async () => {
      await result.current.sendOTP("+14168910877");
    });

    // Then verify
    let verified: boolean | undefined;
    await act(async () => {
      verified = await result.current.verifyOTP("482910");
    });

    expect(verified).toBe(true);
    // Unlocks the SMS switch in notification preferences
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ["notification-settings", "test-cuid"],
    });
    expect(result.current.isModalOpen).toBe(false);
    expect(onVerified).toHaveBeenCalled();
  });

  it("should handle failed OTP verification", async () => {
    mock.onPost("/api/v1/users/test-cuid/verify-phone").reply(200, {
      success: true,
      twilioSid: "VA000",
    });
    mock.onPost("/api/v1/users/test-cuid/confirm-otp").reply(200, {
      success: false,
      data: false,
      error: "Invalid code",
    });

    const { result } = renderHook(() =>
      usePhoneVerification({ cuid: "test-cuid" })
    );

    await act(async () => {
      await result.current.sendOTP("+14168910877");
    });

    let verified: boolean | undefined;
    await act(async () => {
      verified = await result.current.verifyOTP("000000");
    });

    expect(verified).toBe(false);
    expect(result.current.isModalOpen).toBe(true);
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "error",
      "Invalid Code",
      expect.any(String)
    );
  });

  it("should handle API errors on send", async () => {
    mock.onPost("/api/v1/users/test-cuid/verify-phone").reply(500, {
      message: "Internal server error",
    });

    const { result } = renderHook(() =>
      usePhoneVerification({ cuid: "test-cuid" })
    );

    let success: boolean | undefined;
    await act(async () => {
      success = await result.current.sendOTP("+14168910877");
    });

    expect(success).toBe(false);
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "error",
      "Failed to Send Code",
      expect.any(String)
    );
  });

  it("should not send when cuid is empty", async () => {
    const { result } = renderHook(() => usePhoneVerification({ cuid: "" }));

    let success: boolean | undefined;
    await act(async () => {
      success = await result.current.sendOTP("+14168910877");
    });

    expect(success).toBe(false);
  });

  it("should manage cooldown after sending", async () => {
    mock.onPost("/api/v1/users/test-cuid/verify-phone").reply(200, {
      success: true,
      twilioSid: "VA111",
    });

    const { result } = renderHook(() =>
      usePhoneVerification({ cuid: "test-cuid" })
    );

    await act(async () => {
      await result.current.sendOTP("+14168910877");
    });

    expect(result.current.cooldown).toBeGreaterThan(0);
  });
});

import { AxiosError } from "axios";
import { renderHook } from "@testing-library/react";
import { APIErrorHandler } from "@utils/errorHandler";
import { useErrorHandler } from "@hooks/useErrorHandler";

// Mock useNotification
const mockMessage = {
  error: jest.fn(),
};

const mockOpenNotification = jest.fn();

jest.mock("@hooks/useNotification", () => ({
  useNotification: jest.fn(() => ({
    message: mockMessage,
    openNotification: mockOpenNotification,
  })),
}));

// Mock useRouter
const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: mockPush,
  })),
}));

describe("useErrorHandler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Error Parsing", () => {
    it("should parse structured API error response", () => {
      const error = {
        success: false,
        message: "Test error message",
        statusCode: 400,
        errors: [],
      };

      const parsed = APIErrorHandler.parseError(error);

      expect(parsed.success).toBe(false);
      expect(parsed.message).toBe("Test error message");
      expect(parsed.statusCode).toBe(400);
    });

    it("should parse Axios error with response", () => {
      const axiosError = new AxiosError("Request failed");
      axiosError.response = {
        status: 404,
        data: {
          message: "Resource not found",
        },
        statusText: "Not Found",
        headers: {},
        config: {} as any,
      };

      const parsed = APIErrorHandler.parseError(axiosError);

      expect(parsed.statusCode).toBe(404);
      expect(parsed.message).toBe("Resource not found");
    });

    it("should parse network error (no response)", () => {
      const axiosError = new AxiosError("Network Error");
      axiosError.request = {};

      const parsed = APIErrorHandler.parseError(axiosError);

      expect(parsed.type).toBe("network");
      expect(parsed.message).toContain("Network error");
    });
  });

  describe("Authentication Errors (401)", () => {
    it("should redirect to login on 401 authentication error", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = {
        success: false,
        message: "Authentication required",
        statusCode: 401,
      };

      result.current.handleError(error);

      expect(mockMessage.error).toHaveBeenCalledWith(
        "Session expired. Please log in again."
      );
      expect(mockPush).toHaveBeenCalledWith("/login");
    });
  });

  describe("Authorization Errors (403)", () => {
    it("should show openNotification for 403 authorization error", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = {
        success: false,
        message: "Access denied",
        statusCode: 403,
      };

      result.current.handleError(error);

      // 403 errors use openNotification with "Authorization Error" title, not message.error
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Authorization Error",
        "Access denied",
        { duration: 12 }
      );
      expect(mockMessage.error).not.toHaveBeenCalled();
    });
  });

  describe("Validation Errors", () => {
    it("should display single validation error via openNotification", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = {
        success: false,
        message: "Validation failed",
        statusCode: 422,
        errors: [
          {
            path: "email",
            message: "Email is required",
          },
        ],
      };

      result.current.handleError(error);

      // Single validation errors use openNotification (not message.error)
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Validation Error",
        expect.stringContaining("Email is required"),
        { duration: 12 }
      );
      expect(mockMessage.error).not.toHaveBeenCalled();
    });

    it("should display multiple validation errors as openNotification", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = {
        success: false,
        message: "Validation failed",
        statusCode: 422,
        errors: [
          {
            path: "email",
            message: "Email is required",
          },
          {
            path: "password",
            message: "Password must be at least 8 characters",
          },
        ],
      };

      result.current.handleError(error);

      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Validation Error",
        expect.stringContaining("Email is required"),
        { duration: 12 }
      );
    });

    it("should return field errors when showFieldErrors is true", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = {
        success: false,
        message: "Validation failed",
        statusCode: 422,
        errors: [
          {
            path: "email",
            message: "Email is required",
          },
          {
            path: "password",
            message: "Password is required",
          },
        ],
      };

      const response = result.current.handleValidationError(error);

      expect((response as any).fieldErrors).toEqual({
        email: "Email is required",
        password: "Password is required",
      });
    });
  });

  describe("Server Errors", () => {
    it("should display server error as openNotification with duration 12", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = {
        success: false,
        message: "Internal server error",
        statusCode: 500,
      };

      result.current.handleError(error);

      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Server Error",
        "Internal server error",
        { duration: 12 }
      );
    });
  });

  describe("Network Errors", () => {
    it("should display network error via openNotification", () => {
      const { result } = renderHook(() => useErrorHandler());

      const axiosError = new AxiosError("Network Error");
      axiosError.request = {};

      result.current.handleError(axiosError);

      // Network errors use openNotification, not message.error
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Network Error",
        expect.stringContaining("Network error"),
        { duration: 12 }
      );
      expect(mockMessage.error).not.toHaveBeenCalled();
    });
  });

  describe("Silent Error Mode", () => {
    it("should not show notification when using handleSilentError", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = {
        success: false,
        message: "Test error",
        statusCode: 400,
      };

      result.current.handleSilentError(error);

      expect(mockMessage.error).not.toHaveBeenCalled();
      expect(mockOpenNotification).not.toHaveBeenCalled();
    });

    it("should still redirect to login on 401 even in silent mode", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = {
        success: false,
        message: "Unauthorized",
        statusCode: 401,
      };

      result.current.handleSilentError(error);

      // Auth errors always show message and redirect (bypass silent mode)
      expect(mockMessage.error).toHaveBeenCalledWith(
        "Session expired. Please log in again."
      );
      expect(mockPush).toHaveBeenCalledWith("/login");
    });
  });

  describe("Custom Options", () => {
    it("should respect showNotification option", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = {
        success: false,
        message: "Test error",
        statusCode: 400,
      };

      result.current.handleError(error, { showNotification: false });

      expect(mockMessage.error).not.toHaveBeenCalled();
      expect(mockOpenNotification).not.toHaveBeenCalled();
    });

    it("should use error message when a generic Error is provided", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = new Error("Generic error");

      result.current.handleError(error, {
        fallbackMessage: "Custom fallback message",
      });

      // Generic JS errors go to the default case: openNotification with "Request Error"
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Request Error",
        "Generic error",
        { duration: 12 }
      );
      expect(mockMessage.error).not.toHaveBeenCalled();
    });
  });

  describe("handleValidationError", () => {
    it("should enable field errors and notifications by default", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = {
        success: false,
        message: "Validation failed",
        statusCode: 422,
        errors: [
          {
            path: "email",
            message: "Email is invalid",
          },
        ],
      };

      const response = result.current.handleValidationError(error);

      expect((response as any).fieldErrors).toBeDefined();
      expect((response as any).fieldErrors?.email).toBe("Email is invalid");
    });
  });
});

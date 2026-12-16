import { AxiosResponse, AxiosError } from "axios";
import {
  APIErrorResponse,
  APIErrorHandler,
  ValidationError,
} from "@utils/errorHandler";

describe("errorHandler", () => {
  describe("APIErrorHandler.parseError", () => {
    it("should parse structured API error responses", () => {
      const error = {
        success: false,
        message: "Validation failed",
        errors: [{ message: "Email is required", path: "email" }],
        statusCode: 422,
      };

      const result = APIErrorHandler.parseError(error);

      expect(result).toEqual({
        success: false,
        message: "Validation failed",
        errors: [{ message: "Email is required", path: "email" }],
        statusCode: 422,
        type: "validation",
      });
    });

    it("should handle Axios errors with response", () => {
      const axiosError = new AxiosError("Request failed");
      axiosError.response = {
        status: 404,
        data: {
          message: "Resource not found",
        },
      } as AxiosResponse;

      const result = APIErrorHandler.parseError(axiosError);

      expect(result).toEqual({
        success: false,
        message: "Resource not found",
        errors: [],
        statusCode: 404,
        type: "unknown",
      });
    });

    it("should handle Axios network errors (no response)", () => {
      const axiosError = new AxiosError("Network Error");
      axiosError.request = {}; // Request was made but no response

      const result = APIErrorHandler.parseError(axiosError);

      expect(result).toEqual({
        success: false,
        message: "Network error. Please check your connection and try again.",
        type: "network",
      });
    });

    it("should handle generic JavaScript errors", () => {
      const error = new Error("Something went wrong");

      const result = APIErrorHandler.parseError(error);

      expect(result).toEqual({
        success: false,
        message: "Something went wrong",
        type: "unknown",
      });
    });

    it("should handle unknown error types", () => {
      const error = "Some random error";

      const result = APIErrorHandler.parseError(error);

      expect(result).toEqual({
        success: false,
        message: "An unexpected error occurred. Please try again.",
        type: "unknown",
      });
    });

    it("should categorize errors by HTTP status code", () => {
      const cases = [
        { status: 401, type: "authentication" },
        { status: 403, type: "authorization" },
        { status: 500, type: "server" },
      ];

      cases.forEach(({ status, type }) => {
        const axiosError = new AxiosError("Error");
        axiosError.response = {
          status,
          data: { message: "Request failed" },
        } as AxiosResponse;

        const result = APIErrorHandler.parseError(axiosError);
        expect(result.type).toBe(type);
        expect(result.statusCode).toBe(status);
      });
    });

    it("should handle Axios error with structured API response and validation errors", () => {
      const axiosError = new AxiosError("Validation Failed");
      axiosError.response = {
        status: 422,
        data: {
          message: "Validation failed",
          errors: [
            { message: "Email is required", path: "email" },
            { message: "Password is required", path: "password" },
          ],
        },
      } as AxiosResponse;

      const result = APIErrorHandler.parseError(axiosError);

      expect(result.type).toBe("validation");
      expect(result.errors).toHaveLength(2);
      expect(result.statusCode).toBe(422);
    });

    it("should use default message when response data is plain text", () => {
      const axiosError = new AxiosError("Bad Request");
      axiosError.response = {
        status: 400,
        data: "Bad Request",
      } as AxiosResponse;

      const result = APIErrorHandler.parseError(axiosError);

      expect(result.message).toBe(
        "Bad request. Please check your input and try again."
      );
    });

    it("should handle structured error with status property", () => {
      const error = {
        success: false,
        message: "Unauthorized access",
        status: 401,
      };

      const result = APIErrorHandler.parseError(error);
      expect(result.statusCode).toBe(401);
      expect(result.type).toBe("authentication");
    });
  });

  describe("getStatusMessage", () => {
    it("should return appropriate messages for common HTTP status codes", () => {
      const testCases = [
        { code: 404, expected: /not found/i },
        { code: 503, expected: /service unavailable/i },
      ];

      testCases.forEach(({ code, expected }) => {
        const axiosError = new AxiosError("Error");
        axiosError.response = {
          status: code,
          data: {},
        } as AxiosResponse;

        const result = APIErrorHandler.parseError(axiosError);
        expect(result.message).toMatch(expected);
      });
    });

    it("should return default message for unknown status codes", () => {
      const axiosError = new AxiosError("Error");
      axiosError.response = {
        status: 999,
        data: {},
      } as AxiosResponse;

      const result = APIErrorHandler.parseError(axiosError);
      expect(result.message).toMatch(/unexpected error/i);
    });
  });

  describe("formatValidationErrors", () => {
    it("should return empty string for empty, null or undefined errors", () => {
      expect(APIErrorHandler.formatValidationErrors([])).toBe("");
      expect(APIErrorHandler.formatValidationErrors(null as any)).toBe("");
      expect(APIErrorHandler.formatValidationErrors(undefined as any)).toBe("");
    });

    it("should return single error message for one error", () => {
      const errors: ValidationError[] = [
        { message: "Email is required", path: "email" },
      ];

      expect(APIErrorHandler.formatValidationErrors(errors)).toBe(
        "Email is required"
      );
    });

    it("should format multiple errors with bullet points", () => {
      const errors: ValidationError[] = [
        { message: "Email is required", path: "email" },
        { message: "Password must be at least 8 characters", path: "password" },
        { message: "Name is required", path: "name" },
      ];

      const result = APIErrorHandler.formatValidationErrors(errors);

      expect(result).toContain("• Email is required");
      expect(result).toContain("• Password must be at least 8 characters");
      expect(result).toContain("• Name is required");
      expect(result.split("\n")).toHaveLength(3);
    });
  });

  describe("getFieldErrors", () => {
    it("should return empty object for empty, null or undefined errors", () => {
      expect(APIErrorHandler.getFieldErrors([])).toEqual({});
      expect(APIErrorHandler.getFieldErrors(null as any)).toEqual({});
      expect(APIErrorHandler.getFieldErrors(undefined as any)).toEqual({});
    });

    it("should map errors to field paths, including nested paths", () => {
      const errors: ValidationError[] = [
        { message: "Email is required", path: "email" },
        { message: "Street is required", path: "address.street" },
      ];

      expect(APIErrorHandler.getFieldErrors(errors)).toEqual({
        email: "Email is required",
        "address.street": "Street is required",
      });
    });

    it("should handle duplicate field paths (last error wins)", () => {
      const errors: ValidationError[] = [
        { message: "Email is required", path: "email" },
        { message: "Email is invalid", path: "email" },
      ];

      const result = APIErrorHandler.getFieldErrors(errors);

      expect(result).toEqual({
        email: "Email is invalid",
      });
    });
  });

  describe("shouldReload", () => {
    it("should return true for 401 authentication errors", () => {
      const errorResponse: APIErrorResponse = {
        success: false,
        message: "Unauthorized",
        type: "authentication",
        statusCode: 401,
      };

      expect(APIErrorHandler.shouldReload(errorResponse)).toBe(true);
    });

    it("should return false for non-401 authentication errors", () => {
      const errorResponse: APIErrorResponse = {
        success: false,
        message: "Authentication failed",
        type: "authentication",
        statusCode: 403,
      };

      expect(APIErrorHandler.shouldReload(errorResponse)).toBe(false);
    });

    it("should return false for other error types", () => {
      const testCases: APIErrorResponse[] = [
        {
          success: false,
          message: "Validation error",
          type: "validation",
          statusCode: 422,
        },
        {
          success: false,
          message: "Server error",
          type: "server",
          statusCode: 500,
        },
        {
          success: false,
          message: "Network error",
          type: "network",
        },
      ];

      testCases.forEach((errorResponse) => {
        expect(APIErrorHandler.shouldReload(errorResponse)).toBe(false);
      });
    });
  });

  describe("shouldLog", () => {
    it("should return true for server and unknown errors", () => {
      const cases: APIErrorResponse[] = [
        {
          success: false,
          message: "Internal server error",
          type: "server",
          statusCode: 500,
        },
        { success: false, message: "Something went wrong", type: "unknown" },
      ];

      cases.forEach((errorResponse) => {
        expect(APIErrorHandler.shouldLog(errorResponse)).toBe(true);
      });
    });

    it("should return false for user errors", () => {
      const testCases: APIErrorResponse[] = [
        {
          success: false,
          message: "Validation error",
          type: "validation",
          statusCode: 422,
        },
        {
          success: false,
          message: "Authentication required",
          type: "authentication",
          statusCode: 401,
        },
        {
          success: false,
          message: "Access denied",
          type: "authorization",
          statusCode: 403,
        },
        {
          success: false,
          message: "Network error",
          type: "network",
        },
      ];

      testCases.forEach((errorResponse) => {
        expect(APIErrorHandler.shouldLog(errorResponse)).toBe(false);
      });
    });
  });

  describe("Error type inference from message", () => {
    it("should infer error type from message keywords", () => {
      const cases = [
        { message: "Invalid input provided", type: "validation" },
        { message: "Please login to continue", type: "authentication" },
        {
          message: "You don't have permission to access this resource",
          type: "authorization",
        },
        { message: "Connection timeout occurred", type: "network" },
        { message: "Internal error", type: "server" },
      ];

      cases.forEach(({ message, type }) => {
        const result = APIErrorHandler.parseError({ success: false, message });
        expect(result.type).toBe(type);
      });
    });
  });
});

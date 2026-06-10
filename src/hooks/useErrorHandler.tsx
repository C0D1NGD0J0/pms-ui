"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useNotification } from "@hooks/useNotification";
import {
  ErrorDisplayOptions,
  APIErrorResponse,
  APIErrorHandler,
} from "@utils/errorHandler";

export function useErrorHandler() {
  const { message, openNotification } = useNotification();
  const router = useRouter();

  const handleError = useCallback(
    (error: any, options: ErrorDisplayOptions = {}) => {
      const {
        showNotification = true,
        showFieldErrors = false,
        fallbackMessage = "An unexpected error occurred",
      } = options;

      const errorResponse: APIErrorResponse = APIErrorHandler.parseError(error);

      // Check if session expired and redirect
      if (APIErrorHandler.shouldReload(errorResponse)) {
        message.error("Session expired. Please log in again.");
        const currentPath =
          typeof window !== "undefined"
            ? window.location.pathname + window.location.search
            : "";
        const returnParam =
          currentPath && currentPath !== "/"
            ? `?returnUrl=${encodeURIComponent(currentPath)}`
            : "";
        router.push(`/login${returnParam}`);
        return errorResponse;
      }

      if (errorResponse.type === "validation" && errorResponse.errors?.length) {
        if (showFieldErrors) {
          return {
            ...errorResponse,
            fieldErrors: APIErrorHandler.getFieldErrors(errorResponse.errors),
          };
        }

        if (showNotification) {
          const validationMessage = APIErrorHandler.formatValidationErrors(
            errorResponse.errors
          );

          if (errorResponse.errors.length === 1) {
            openNotification("error", "Validation Error", validationMessage, {
              duration: 12,
            });
          } else {
            openNotification("error", "Validation Error", validationMessage, {
              duration: 12,
            });
          }
        }

        return errorResponse;
      }

      if (showNotification) {
        const displayMessage = errorResponse.message || fallbackMessage;

        switch (errorResponse.type) {
          case "network":
            openNotification("error", "Network Error", displayMessage, {
              duration: 12,
            });
            break;
          case "server":
            openNotification("error", "Server Error", displayMessage, {
              duration: 12,
            });
            break;
          case "authorization":
            openNotification("error", "Authorization Error", displayMessage, {
              duration: 12,
            });
            break;
          default:
            openNotification("error", "Request Error", displayMessage, {
              duration: 12,
            });
        }
      }

      return errorResponse;
    },
    [message, openNotification, router]
  );

  const handleValidationError = useCallback(
    (error: any) => {
      return handleError(error, {
        showNotification: true,
        showFieldErrors: true,
      });
    },
    [handleError]
  );

  const handleSilentError = useCallback(
    (error: any) => {
      return handleError(error, {
        showNotification: false,
        showFieldErrors: false,
      });
    },
    [handleError]
  );

  const handleMutationError = useCallback(
    (error: any, customMessage?: string) => {
      return handleError(error, {
        showNotification: true,
        showFieldErrors: false,
        fallbackMessage: customMessage,
      });
    },
    [handleError]
  );

  const handleQueryError = useCallback(
    (error: any) => {
      return handleError(error, {
        showNotification: true,
        showFieldErrors: false,
      });
    },
    [handleError]
  );

  return {
    handleError,
    handleValidationError,
    handleSilentError,
    handleMutationError,
    handleQueryError,
    parseError: APIErrorHandler.parseError,
  };
}

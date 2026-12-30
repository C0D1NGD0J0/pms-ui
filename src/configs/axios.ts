import * as Sentry from "@sentry/nextjs";
import { generateUUID } from "@utils/uuid";
import { EventTypes, events } from "@services/events";
import {
  resetIdempotencyKey,
  getIdempotencyKey,
  setPending,
  isPending,
} from "@configs/idempotency";
import axios, {
  AxiosRequestConfig,
  AxiosResponse,
  AxiosInstance,
  AxiosHeaders,
  AxiosError,
} from "axios";

declare module "axios" {
  interface AxiosRequestConfig {
    formId?: string; // e.g. 'send-invitation', 'create-lease'
  }
}

export const signOutAndRedirectToLogin = () => {
  sessionStorage.removeItem("auth-storage");
  events.publish(EventTypes.AUTH_FAILURE, { reason: "token_refresh_failed" });
  if (typeof window !== "undefined") {
    // Give AUTH_FAILURE listeners a tick to clear the user before the page unloads
    setTimeout(() => {
      const currentPath = window.location.pathname + window.location.search;
      const isAuthPage =
        currentPath.startsWith("/login") || currentPath.startsWith("/register");
      const returnParam =
        !isAuthPage && currentPath !== "/"
          ? `?returnUrl=${encodeURIComponent(currentPath)}`
          : "";
      window.location.href = `/login${returnParam}`;
    }, 100);
  }
};

// Inside the app SessionExpiredModal listens for SESSION_EXPIRED and keeps the
// page (and any unsaved form) on screen while the user signs in again. The modal
// must stay mounted in the protected layout: with no listener this falls back
// to signing out and redirecting.
const handleAuthFailure = () => {
  if (events.getSubscriberCount(EventTypes.SESSION_EXPIRED) > 0) {
    events.publish(EventTypes.SESSION_EXPIRED, null);
    return;
  }
  signOutAndRedirectToLogin();
};

const triggerUserRefresh = () => {
  events.publish(EventTypes.TOKEN_REFRESHED, {
    timestamp: new Date().toISOString(),
  });
};

interface IAxiosService {
  axios: AxiosInstance;
  get<T = any>(
    url: string,
    params?: object,
    config?: AxiosRequestConfig
  ): Promise<T>;
  post<T = any>(
    url: string,
    data?: object,
    config?: AxiosRequestConfig
  ): Promise<T>;
  put<T = any>(
    url: string,
    data?: object,
    config?: AxiosRequestConfig
  ): Promise<T>;
  delete<T = any>(
    url: string,
    params?: object,
    config?: AxiosRequestConfig
  ): Promise<T>;
  getInstance(): AxiosInstance;
}

class AxiosService implements IAxiosService {
  public axios: AxiosInstance;
  private refreshPromise: Promise<any> | null = null;

  constructor() {
    this.axios = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
      withCredentials: true,
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 45000,
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    this.axios.interceptors.request.use(
      (config) => {
        // Attach a per-request trace ID so the full journey can be followed:
        // frontend Sentry → axios request → backend logs → backend Sentry.
        const requestId = generateUUID();
        config.headers ??= new AxiosHeaders();
        config.headers["x-request-id"] = requestId;

        // Forward user's language preference so the backend returns pre-translated messages.
        if (typeof document !== "undefined") {
          const match = document.cookie.match(/(?:^|; )NEXT_LOCALE=([^;]*)/);
          if (match) {
            config.headers["Accept-Language"] = decodeURIComponent(match[1]);
          }
        }

        // When the payload is FormData, the default Content-Type: application/json
        // causes axios to JSON-stringify the FormData (stripping files).
        // Clear it so axios sends the correct multipart/form-data with boundary.
        if (config.data instanceof FormData) {
          config.headers.delete("Content-Type");
        }

        // Breadcrumb scoped to this request — does not mutate the global Sentry scope.
        Sentry.addBreadcrumb({
          category: "http",
          type: "http",
          level: "info",
          message: "Axios request initiated",
          data: { requestId, url: config.url, method: config.method },
        });

        const { formId, method } = config;
        const isMutation = ["post", "patch", "delete"].includes(
          method?.toLowerCase() ?? ""
        );

        if (formId && isMutation) {
          if (isPending(formId)) {
            return Promise.reject(new Error("Request already in progress"));
          }
          setPending(formId, true);
          config.headers["idempotency-key"] = getIdempotencyKey(formId);
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    this.axios.interceptors.response.use(
      (response: AxiosResponse) => {
        const formId = response.config.formId;
        if (formId) {
          resetIdempotencyKey(formId);
          setPending(formId, false);
        }
        return response;
      },
      async (error: AxiosError) => {
        const formId = (
          error.config as AxiosRequestConfig & { formId?: string }
        )?.formId;
        const originalRequest = error.config as AxiosRequestConfig & {
          _retry?: boolean;
        };

        // Add backend request-ID as a breadcrumb for Sentry correlation
        // without mutating the global scope (which is shared across concurrent requests).
        const requestId = error.response?.headers["x-request-id"] as
          | string
          | undefined;
        if (requestId) {
          Sentry.addBreadcrumb({
            category: "http",
            message: "Backend request ID",
            data: { requestId },
            level: "info",
          });
        }

        // Handle 429 (rate limit) errors - never retry
        if (error.response?.status === 429) {
          const retryAfter = error.response.headers["retry-after"];
          const waitTime = retryAfter ? parseInt(retryAfter, 10) : 60;

          if (formId) setPending(formId, false);

          console.warn(
            "Rate limit hit:",
            originalRequest?.url,
            "Retry-After:",
            retryAfter
          );

          // Publish rate limit event for UI notification
          events.publish(EventTypes.RATE_LIMIT_EXCEEDED, {
            url: originalRequest?.url,
            retryAfter: waitTime,
            message: `Too many requests. Please wait ${waitTime} seconds before trying again.`,
          });

          return Promise.reject(error);
        }

        // Check for 401 errors that aren't already retried
        if (
          error.response?.status === 401 &&
          !originalRequest?._retry &&
          originalRequest?.url !== "/api/v1/auth/refresh_token"
        ) {
          originalRequest._retry = true;

          // Deduplicate: only the first 401 fires a refresh request.
          // All concurrent 401s share the same promise.
          if (!this.refreshPromise) {
            this.refreshPromise = this.axios
              .post("/api/v1/auth/refresh_token")
              .finally(() => {
                this.refreshPromise = null;
              });
          }

          try {
            await this.refreshPromise;
            triggerUserRefresh();

            // Clear formId pending state before retry so isPending() doesn't reject the retry.
            if (formId) setPending(formId, false);

            return this.axios(originalRequest);
          } catch (refreshError) {
            if (formId) setPending(formId, false);
            handleAuthFailure();
            return Promise.reject(refreshError);
          }
        }

        // Handle refresh token endpoint auth errors
        if (
          originalRequest?.url === "/api/v1/auth/refresh_token" &&
          error.response?.status === 401
        ) {
          if (process.env.NODE_ENV === "development") {
            console.warn("Refresh token expired, logging out");
          }
          handleAuthFailure();
        }

        if (formId) setPending(formId, false);
        return Promise.reject(error);
      }
    );
  }

  async get<T = any>(
    url: string,
    params?: object,
    config?: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response = await this.axios.get(url, {
        ...config,
        params,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  async post<T = any>(
    url: string,
    data?: object,
    config?: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response = await this.axios.post(url, data, config);
      return response?.data;
    } catch (error) {
      throw error;
    }
  }

  async put<T = any>(
    url: string,
    data?: object,
    config?: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response = await this.axios.put(url, data, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  async patch<T = any>(
    url: string,
    data?: object,
    config?: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response = await this.axios.patch(url, data, config);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  async delete<T = any>(
    url: string,
    params?: object,
    config?: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response = await this.axios.delete(url, {
        ...config,
        params,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  getInstance(): AxiosInstance {
    return this.axios;
  }
}

const axiosService = new AxiosService();
export default axiosService;

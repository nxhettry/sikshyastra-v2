import { isMaintenanceError, MAINTENANCE_EVENT } from "@/lib/maintenance";
import axios, { AxiosInstance, AxiosRequestConfig } from "axios";
import { IApiResponse } from "./types";
import { apiBaseUrl } from "./base-url";

const baseUrl = apiBaseUrl;

export class ApiClientError extends Error {
  statusCode?: number;
  details?: unknown;

  constructor(message: string, options?: { statusCode?: number; details?: unknown }) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = options?.statusCode;
    this.details = options?.details;
  }
}

class ApiClient {
  private axiosInstance: AxiosInstance;

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: baseUrl,
      withCredentials: true,
      headers: {
        "Content-Type": "application/json",
      },
    });

    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error) => {
        if (typeof window !== "undefined" && isMaintenanceError(error.response?.data?.error) && !window.location.pathname.startsWith("/platform")) {
          window.dispatchEvent(new Event(MAINTENANCE_EVENT));
        }
        if (error.response?.status === 401) {
          // Expected for unauthenticated visits to /user/me — don't spam error console
          console.debug("Unauthorized access", error.config?.url);
        }
        return Promise.reject(error);
      }
    );
  }

  private async request<T>(
    endpoint: string,
    method: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response = await this.axiosInstance.request<IApiResponse<T>>({
        url: endpoint,
        method,
        data,
        ...config,
      });

      const result = response.data;

      if (!result.success) {
        throw new ApiClientError(result.message || "API Request Failed", {
          details: result.error,
        });
      }

      return result.data as T;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        // Extract meaningful error message from response
        const errorResponse = error.response?.data as IApiResponse<unknown> | undefined;
        const errorMessage = errorResponse?.message || error.message || "Network Error";

        const status = error.response?.status;
        // Expected "feature unavailable" responses shouldn't be logged as failures:
        // - 401 on /user/me is the normal "not logged in" signal
        // - 401/503 on /push/public-key means there is no session or the server
        //   has no VAPID keys configured; the push opt-in UI simply stays hidden
        const isExpectedFailure =
          (status === 401 && endpoint === "/user/me") ||
          ((status === 401 || status === 503) && endpoint === "/push/public-key");
        if (!isExpectedFailure) {
          console.error(`[ApiClient] ${method} ${endpoint} failed`, {
            status,
            message: errorMessage,
            responseStatus: status,
            responseData: error.response?.data,
            errorDetails: errorResponse?.error,
          });
        } else {
          console.debug(`[ApiClient] ${method} ${endpoint} → unavailable (expected)`, {
            status,
            message: errorMessage,
          });
        }

        // Don't show toast here - let the calling component handle it
        throw new ApiClientError(errorMessage, {
          statusCode: error.response?.status,
          details: errorResponse?.error,
        });
      }
      if (error instanceof ApiClientError) {
        throw error;
      }
      throw new ApiClientError(error instanceof Error ? error.message : "Unknown Error");
    }
  }

  get<T>(endpoint: string, config?: AxiosRequestConfig) {
    return this.request<T>(endpoint, "GET", undefined, config);
  }

  post<T>(endpoint: string, data: unknown, config?: AxiosRequestConfig) {
    return this.request<T>(endpoint, "POST", data, config);
  }

  put<T>(endpoint: string, data: unknown, config?: AxiosRequestConfig) {
    return this.request<T>(endpoint, "PUT", data, config);
  }

  patch<T>(endpoint: string, data: unknown, config?: AxiosRequestConfig) {
    return this.request<T>(endpoint, "PATCH", data, config);
  }

  delete<T>(endpoint: string, config?: AxiosRequestConfig) {
    return this.request<T>(endpoint, "DELETE", undefined, config);
  }
}

export const apiClient = new ApiClient();

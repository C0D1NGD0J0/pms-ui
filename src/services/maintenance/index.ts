import axios from "@configs/axios";
import { dollarsToCents } from "@utils/currencyMapper";
import type {
  SubmitWorkOrderPayload,
  ReviewWorkOrderPayload,
  SubmitInvoicePayload,
  MaintenanceListItem,
  MaintenanceRequest,
  MaintenanceStats,
} from "@interfaces/maintenanceRequest.interface";

export interface RawMRListItem {
  _id: string;
  mruid: string;
  cuid: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  scheduledDate?: string;
  propertyId?: {
    _id: string;
    pid?: string;
    title?: string;
    address?: { fullAddress?: string };
  };
  vendorId?:
    | {
        _id: string;
        email?: string;
        firstName?: string;
        lastName?: string;
      }
    | string
    | null;
  vendorName?: string | null;
  invoice?: {
    invuid?: string | null;
    status?: "pending" | "approved" | "rejected" | "paid";
    amountInCents?: number | null;
    submittedAt?: string | null;
    vendorPayoutStatus?: "pending" | "paid" | null;
  } | null;
  workOrder?: { status?: string; estimatedCostInCents?: number };
  assignedTechnician?: {
    uid?: string;
    name: string;
    phone?: string;
    email?: string;
  };
  aiAnalysis?: MaintenanceListItem["aiAnalysis"];
}

export interface MaintenanceListResponse {
  success: boolean;
  data: {
    items: RawMRListItem[];
    // Shape of the API's paginateResult()
    pagination?: {
      total: number;
      perPage: number;
      totalPages: number;
      currentPage: number;
      hasMoreResource: boolean;
    };
  };
}

export interface MaintenanceStatsResponse {
  success: boolean;
  data: MaintenanceStats;
}

export interface MaintenanceRequestResponse {
  success: boolean;
  data: MaintenanceRequest;
}

export interface MaintenanceFilters {
  status?: string;
  priority?: string;
  category?: string;
  pid?: string;
  puid?: string;
  vendorUid?: string;
  tenantUid?: string;
  managedByUid?: string;
  isBillable?: boolean;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
  search?: string; // matched against title and mruid on the server
  sort?: string; // e.g. "-createdAt"; whitelisted by the API
  assignedTechnicianUid?: string; // user UID of the assigned technician
}

class MaintenanceService {
  private readonly baseUrl = `/api/v1/maintenance_requests`;

  async listRequests(
    cuid: string,
    filters?: MaintenanceFilters
  ): Promise<MaintenanceListResponse> {
    const params = new URLSearchParams();
    if (filters?.status) params.append("status", filters.status);
    if (filters?.priority) params.append("priority", filters.priority);
    if (filters?.category) params.append("category", filters.category);
    if (filters?.pid) params.append("pid", filters.pid);
    if (filters?.puid) params.append("puid", filters.puid);
    if (filters?.vendorUid) params.append("vendorUid", filters.vendorUid);
    if (filters?.tenantUid) params.append("tenantUid", filters.tenantUid);
    if (filters?.managedByUid)
      params.append("managedByUid", filters.managedByUid);
    if (filters?.isBillable !== undefined)
      params.append("isBillable", String(filters.isBillable));
    if (filters?.dateFrom) params.append("dateFrom", filters.dateFrom);
    if (filters?.dateTo) params.append("dateTo", filters.dateTo);
    if (filters?.page) params.append("page", filters.page.toString());
    if (filters?.limit) params.append("limit", filters.limit.toString());
    if (filters?.search) params.append("search", filters.search);
    if (filters?.sort) params.append("sort", filters.sort);
    if (filters?.assignedTechnicianUid)
      params.append("assignedTechnicianUid", filters.assignedTechnicianUid);

    const url = `${this.baseUrl}/${cuid}${params.toString() ? `?${params.toString()}` : ""}`;
    return axios.get<MaintenanceListResponse>(url);
  }

  async getStats(cuid: string): Promise<MaintenanceStatsResponse> {
    return axios.get(`${this.baseUrl}/${cuid}/stats`);
  }

  async getRequest(
    cuid: string,
    mruid: string
  ): Promise<MaintenanceRequestResponse> {
    return axios.get(`${this.baseUrl}/${cuid}/${mruid}`);
  }

  async createRequest(
    cuid: string,
    payload: {
      pid: string;
      puid?: string;
      title: string;
      description: { text: string; html?: string };
      category: string;
      priority?: string;
      locationDescription?: string;
      permissionToEnter: boolean;
      hasPet?: boolean;
      availabilityInfo?: { preferredDate?: string; options: string[] };
      media?: File[];
    }
  ): Promise<{ success: boolean; data: { mruid: string } }> {
    if (payload.media && payload.media.length > 0) {
      const formData = new FormData();
      formData.append("pid", payload.pid);
      if (payload.puid) formData.append("puid", payload.puid);
      formData.append("title", payload.title);
      // Serialize nested objects as JSON — Multer stores bracket-notation keys
      // as flat strings (e.g. description[text]) which Zod cannot parse as nested
      // objects. parseJsonFields on the server expands JSON-string values back to objects.
      formData.append("description", JSON.stringify(payload.description));
      formData.append("category", payload.category);
      if (payload.priority) formData.append("priority", payload.priority);
      if (payload.locationDescription)
        formData.append("locationDescription", payload.locationDescription);
      formData.append("permissionToEnter", String(payload.permissionToEnter));
      if (payload.hasPet !== undefined)
        formData.append("hasPet", String(payload.hasPet));
      if (payload.availabilityInfo) {
        formData.append(
          "availabilityInfo",
          JSON.stringify(payload.availabilityInfo)
        );
      }
      payload.media.forEach((file, i) =>
        formData.append(`media[${i}][file]`, file)
      );
      return axios.post(`${this.baseUrl}/${cuid}`, formData, {
        formId: `create-maintenance-request-${cuid}`,
      });
    }

    return axios.post(`${this.baseUrl}/${cuid}`, payload, {
      formId: `create-maintenance-request-${cuid}`,
    });
  }

  async assignVendor(
    cuid: string,
    mruid: string,
    payload: { vuid: string; scheduledDate?: string; estimatedCost?: number }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(`${this.baseUrl}/${cuid}/${mruid}/vendor`, payload, {
      formId: `assign-vendor-${mruid}`,
    });
  }

  async respondToAssignment(
    cuid: string,
    mruid: string,
    payload: {
      action: "accept" | "decline" | "abandon";
      reason?: string;
      technician?: {
        name: string;
        phone?: string;
        email?: string;
        uid?: string;
      };
    }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(`${this.baseUrl}/${cuid}/${mruid}/assignment`, payload, {
      formId: `respond-to-assignment-${mruid}`,
    });
  }

  async markWorkDone(
    cuid: string,
    mruid: string,
    payload: { completionNotes?: string; actualCost?: number }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(`${this.baseUrl}/${cuid}/${mruid}/completion`, payload, {
      formId: `mark-work-done-${mruid}`,
    });
  }

  async finalizeCompletion(
    cuid: string,
    mruid: string
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/finalize`,
      {},
      { formId: `finalize-completion-${mruid}` }
    );
  }

  async submitTenantFeedback(
    cuid: string,
    mruid: string,
    payload: {
      status: "confirmed" | "disputed";
      rating?: number;
      comment?: string;
    }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(`${this.baseUrl}/${cuid}/${mruid}/feedback`, payload, {
      formId: `submit-tenant-feedback-${mruid}`,
    });
  }

  async cancelRequest(
    cuid: string,
    mruid: string,
    payload: { reason?: string }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(`${this.baseUrl}/${cuid}/${mruid}/cancel`, payload, {
      formId: `cancel-maintenance-request-${mruid}`,
    });
  }

  async updateRequest(
    cuid: string,
    mruid: string,
    payload: {
      title?: string;
      description?: { text: string; html?: string };
      category?: string;
      priority?: string;
      locationDescription?: string;
      permissionToEnter?: boolean;
      hasPet?: boolean;
      availabilityInfo?: { preferredDate?: string; options: string[] };
      mediaToRemove?: string[];
    },
    mediaFiles?: File[]
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    if (mediaFiles && mediaFiles.length > 0) {
      const formData = new FormData();
      if (payload.title) formData.append("title", payload.title);
      // Serialize nested objects as JSON — Multer stores bracket-notation keys
      // as flat strings which Zod cannot parse as nested objects.
      // parseJsonFields on the server expands JSON-string values back to objects.
      if (payload.description)
        formData.append("description", JSON.stringify(payload.description));
      if (payload.category) formData.append("category", payload.category);
      if (payload.priority) formData.append("priority", payload.priority);
      if (payload.locationDescription)
        formData.append("locationDescription", payload.locationDescription);
      if (payload.permissionToEnter !== undefined)
        formData.append("permissionToEnter", String(payload.permissionToEnter));
      if (payload.hasPet !== undefined)
        formData.append("hasPet", String(payload.hasPet));
      if (payload.availabilityInfo) {
        formData.append(
          "availabilityInfo",
          JSON.stringify(payload.availabilityInfo)
        );
      }
      if (payload.mediaToRemove?.length) {
        formData.append("mediaToRemove", JSON.stringify(payload.mediaToRemove));
      }
      mediaFiles.forEach((file, i) =>
        formData.append(`media[${i}][file]`, file)
      );
      return axios.patch(`${this.baseUrl}/${cuid}/${mruid}`, formData, {
        formId: `update-maintenance-request-${mruid}`,
      });
    }

    return axios.patch(`${this.baseUrl}/${cuid}/${mruid}`, payload, {
      formId: `update-maintenance-request-${mruid}`,
    });
  }

  async submitWorkOrder(
    cuid: string,
    mruid: string,
    payload: SubmitWorkOrderPayload
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.post(`${this.baseUrl}/${cuid}/${mruid}/work_order`, payload, {
      formId: `submit-work-order-${mruid}`,
    });
  }

  async reviewWorkOrder(
    cuid: string,
    mruid: string,
    payload: ReviewWorkOrderPayload
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/work-order/review`,
      payload,
      { formId: `review-work-order-${mruid}` }
    );
  }

  async submitInvoice(
    cuid: string,
    mruid: string,
    payload: SubmitInvoicePayload
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/${mruid}/invoices`,
      { ...payload, amount: dollarsToCents(payload.amount) },
      { formId: `submit-maintenance-invoice-${mruid}` }
    );
  }

  async reviewInvoice(
    cuid: string,
    mruid: string,
    payload: {
      action: "approve" | "reject";
      rejectionReason?: string;
      isBillable?: boolean;
    }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/invoices/review`,
      payload,
      { formId: `review-maintenance-invoice-${mruid}` }
    );
  }

  async scanInvoice(
    cuid: string,
    mruid: string,
    file: File
  ): Promise<{
    success: boolean;
    data: {
      extracted: {
        description: string;
        amountInCents: number;
        confidence: number;
        lineItems?: {
          description: string;
          quantity: number;
          unitPriceInCents: number;
          amountInCents: number;
        }[];
      };
      attachment?: { url: string; key: string; filename: string };
    };
  }> {
    const formData = new FormData();
    formData.append("invoice", file);
    return axios.post(
      `${this.baseUrl}/${cuid}/${mruid}/invoice-scan`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        formId: `scan-maintenance-invoice-${mruid}`,
      }
    );
  }

  async acceptAISuggestion(
    cuid: string,
    mruid: string
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/ai-suggestion/accept`,
      {},
      { formId: `accept-ai-suggestion-${mruid}` }
    );
  }

  async dismissAISuggestion(
    cuid: string,
    mruid: string
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/ai-suggestion/dismiss`,
      {},
      { formId: `dismiss-ai-suggestion-${mruid}` }
    );
  }
}

export const maintenanceService = new MaintenanceService();

export function rawToListItem(item: RawMRListItem): MaintenanceListItem {
  const propertyAddress =
    item.propertyId?.address?.fullAddress ?? item.propertyId?.title ?? "";

  let vendorName: string | null = null;
  if (item.vendorName) {
    vendorName = item.vendorName;
  } else if (item.vendorId && typeof item.vendorId === "object") {
    vendorName =
      `${item.vendorId.firstName ?? ""} ${item.vendorId.lastName ?? ""}`.trim() ||
      null;
  }

  return {
    mruid: item.mruid,
    cuid: item.cuid,
    title: item.title,
    category: item.category as MaintenanceListItem["category"],
    priority: item.priority as MaintenanceListItem["priority"],
    status: item.status as MaintenanceListItem["status"],
    propertyAddress,
    vendorName,
    assignedTechnician: item.assignedTechnician,
    aiAnalysis: item.aiAnalysis,
    invoice: item.invoice,
    createdAt: item.createdAt,
  };
}

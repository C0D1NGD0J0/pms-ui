import axios from "@configs/axios";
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
  vendorId?: {
    _id: string;
    email?: string;
    firstName?: string;
    lastName?: string;
  } | null;
  invoice?: {
    status?: "pending" | "approved" | "rejected" | "paid";
    totalAmountInCents?: number;
    submittedAt?: string;
    vendorPayoutStatus?: "pending" | "paid";
  };
  workOrder?: { status?: string };
  assignedTechnician?: {
    userId?: string;
    name: string;
    phone?: string;
    email?: string;
  };
}

export interface MaintenanceListResponse {
  success: boolean;
  data: {
    items: RawMRListItem[];
    pagination: { total: number; page: number; limit: number; pages: number };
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
      hasPets?: boolean;
      availabilityInfo?: { preferredDate?: string; options: string[] };
      media?: File[];
    }
  ): Promise<{ success: boolean; data: { mruid: string } }> {
    if (payload.media && payload.media.length > 0) {
      const formData = new FormData();
      formData.append("pid", payload.pid);
      if (payload.puid) formData.append("puid", payload.puid);
      formData.append("title", payload.title);
      formData.append("description[text]", payload.description.text);
      if (payload.description.html)
        formData.append("description[html]", payload.description.html);
      formData.append("category", payload.category);
      if (payload.priority) formData.append("priority", payload.priority);
      if (payload.locationDescription)
        formData.append("locationDescription", payload.locationDescription);
      formData.append("permissionToEnter", String(payload.permissionToEnter));
      if (payload.hasPets !== undefined)
        formData.append("hasPets", String(payload.hasPets));
      if (payload.availabilityInfo) {
        if (payload.availabilityInfo.preferredDate)
          formData.append(
            "availabilityInfo[preferredDate]",
            payload.availabilityInfo.preferredDate
          );
        payload.availabilityInfo.options.forEach((opt) =>
          formData.append("availabilityInfo[options][]", opt)
        );
      }
      payload.media.forEach((file, i) =>
        formData.append(`media[${i}][file]`, file)
      );
      return axios.post(`${this.baseUrl}/${cuid}`, formData, {
        formId: "create-maintenance-request",
        headers: { "Content-Type": "multipart/form-data" },
      });
    }

    return axios.post(`${this.baseUrl}/${cuid}`, payload, {
      formId: "create-maintenance-request",
    });
  }

  async assignVendor(
    cuid: string,
    mruid: string,
    payload: { vuid: string; scheduledDate?: string; estimatedCost?: number }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/vendor_assignment`,
      payload,
      { formId: "assign-vendor" }
    );
  }

  async respondToAssignment(
    cuid: string,
    mruid: string,
    payload: {
      action: "accept" | "decline";
      reason?: string;
      technician?: { name: string; phone?: string; email?: string };
    }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(`${this.baseUrl}/${cuid}/${mruid}/assignment`, payload, {
      formId: "respond-to-assignment",
    });
  }

  async markWorkDone(
    cuid: string,
    mruid: string,
    payload: { completionNotes?: string; actualCost?: number }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/mark_work_done`,
      payload,
      { formId: "mark-work-done" }
    );
  }

  async finalizeCompletion(
    cuid: string,
    mruid: string
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/finalize`,
      {},
      { formId: "finalize-completion" }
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
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/tenant_feedback`,
      payload,
      { formId: "submit-tenant-feedback" }
    );
  }

  async cancelRequest(
    cuid: string,
    mruid: string,
    payload: { reason?: string }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/cancel_request`,
      payload,
      { formId: "cancel-maintenance-request" }
    );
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
    }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/update_request`,
      payload,
      { formId: "update-maintenance-request" }
    );
  }

  async submitWorkOrder(
    cuid: string,
    mruid: string,
    payload: SubmitWorkOrderPayload
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.post(`${this.baseUrl}/${cuid}/${mruid}/work_order`, payload, {
      formId: "submit-work-order",
    });
  }

  async reviewWorkOrder(
    cuid: string,
    mruid: string,
    payload: ReviewWorkOrderPayload
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/work_order_review`,
      payload,
      { formId: "review-work-order" }
    );
  }

  async submitInvoice(
    cuid: string,
    mruid: string,
    payload: SubmitInvoicePayload
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/${mruid}/create_invoice`,
      { ...payload, amount: Math.round(payload.amount * 100) },
      { formId: "submit-maintenance-invoice" }
    );
  }

  async reviewInvoice(
    cuid: string,
    mruid: string,
    payload: { action: "approve" | "reject"; rejectionReason?: string }
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${mruid}/invoice_review`,
      payload,
      { formId: "review-maintenance-invoice" }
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
    return axios.post(`${this.baseUrl}/${cuid}/${mruid}/scan_invoice`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  }

  async acceptAISuggestion(
    cuid: string,
    mruid: string
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/${mruid}/ai_suggestion/accept`,
      {},
      { formId: "accept-ai-suggestion" }
    );
  }

  async dismissAISuggestion(
    cuid: string,
    mruid: string
  ): Promise<{ success: boolean; data: MaintenanceRequest }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/${mruid}/ai_suggestion/dismiss`,
      {},
      { formId: "dismiss-ai-suggestion" }
    );
  }
}

export const maintenanceService = new MaintenanceService();

export function rawToListItem(item: RawMRListItem): MaintenanceListItem {
  const propertyAddress =
    item.propertyId?.address?.fullAddress ?? item.propertyId?.title ?? "";

  const vendorName = item.vendorId
    ? `${item.vendorId.firstName ?? ""} ${item.vendorId.lastName ?? ""}`.trim() ||
      null
    : null;

  return {
    mruid: item.mruid,
    cuid: item.cuid,
    title: item.title,
    category: item.category as MaintenanceListItem["category"],
    priority: item.priority as MaintenanceListItem["priority"],
    status: item.status as MaintenanceListItem["status"],
    propertyAddress,
    vendorName,
    createdAt: item.createdAt,
  };
}

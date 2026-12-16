import axios from "@configs/axios";
import { AxiosResponse } from "axios";
import { IServerResponseWithPagination } from "@interfaces/utils.interface";
import {
  IListInspectionsQuery,
  IInspectionListItem,
  IDisputeInspection,
  ICreateInspection,
  IUpdateInspection,
  IInspection,
} from "@interfaces/inspection.interface";

type InspectionResponse = AxiosResponse<{
  success: boolean;
  data: IInspection;
  message?: string;
}>;

type InspectionListResponse = IServerResponseWithPagination<
  IInspectionListItem[]
>;

class InspectionService {
  private readonly baseUrl = `/api/v1/inspections`;

  async listInspections(
    cuid: string,
    query?: IListInspectionsQuery
  ): Promise<InspectionListResponse> {
    return axios.get(`${this.baseUrl}/${cuid}`, query);
  }

  async getInspection(cuid: string, iuid: string): Promise<InspectionResponse> {
    return axios.get(`${this.baseUrl}/${cuid}/${iuid}`);
  }

  async createInspection(
    cuid: string,
    data: ICreateInspection
  ): Promise<InspectionResponse> {
    return axios.post(`${this.baseUrl}/${cuid}`, data, {
      formId: "create-inspection",
    });
  }

  async updateInspection(
    cuid: string,
    iuid: string,
    data: IUpdateInspection,
    mediaFiles?: { roomIndex: number; file: File }[]
  ): Promise<InspectionResponse> {
    if (mediaFiles && mediaFiles.length > 0) {
      const formData = new FormData();
      if (data.rooms) formData.append("rooms", JSON.stringify(data.rooms));
      if (data.overallCondition)
        formData.append("overallCondition", data.overallCondition);
      if (data.overallNotes)
        formData.append("overallNotes", JSON.stringify(data.overallNotes));
      if (data.mediaToRemove?.length)
        formData.append("mediaToRemove", JSON.stringify(data.mediaToRemove));

      // Group files by room index for room-targeted uploads
      const byRoom = new Map<number, File[]>();
      mediaFiles.forEach(({ roomIndex, file }) => {
        const list = byRoom.get(roomIndex) || [];
        list.push(file);
        byRoom.set(roomIndex, list);
      });
      byRoom.forEach((files, roomIndex) => {
        files.forEach((file, fileIdx) => {
          formData.append(`rooms[${roomIndex}][media][${fileIdx}][file]`, file);
        });
      });

      return axios.patch(`${this.baseUrl}/${cuid}/${iuid}`, formData, {
        formId: `update-inspection-${iuid}`,
      });
    }
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}`, data, {
      formId: `update-inspection-${iuid}`,
    });
  }

  async uploadMedia(
    cuid: string,
    iuid: string,
    files: { roomIndex: number; file: File }[]
  ): Promise<InspectionResponse> {
    const formData = new FormData();
    const byRoom = new Map<number, File[]>();
    files.forEach(({ roomIndex, file }) => {
      const list = byRoom.get(roomIndex) || [];
      list.push(file);
      byRoom.set(roomIndex, list);
    });
    byRoom.forEach((roomFiles, roomIndex) => {
      roomFiles.forEach((file, fileIdx) => {
        formData.append(`rooms[${roomIndex}][media][${fileIdx}][file]`, file);
      });
    });
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}`, formData, {
      formId: `upload-inspection-media-${iuid}`,
    });
  }

  async submitInspection(
    cuid: string,
    iuid: string
  ): Promise<InspectionResponse> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${iuid}/submit`,
      {},
      {
        formId: `submit-inspection-${iuid}`,
      }
    );
  }

  async reviewInspection(
    cuid: string,
    iuid: string,
    data: {
      overallCondition?: string;
      overallNotes?: { text: string; html?: string };
      refundAmount?: number;
    }
  ): Promise<InspectionResponse> {
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}/review`, data, {
      formId: `review-inspection-${iuid}`,
    });
  }

  async approveInspection(
    cuid: string,
    iuid: string,
    refundAmount?: number
  ): Promise<InspectionResponse> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${iuid}/approve`,
      { ...(refundAmount !== undefined && { refundAmount }) },
      { formId: `approve-inspection-${iuid}` }
    );
  }

  async rejectInspection(
    cuid: string,
    iuid: string,
    data: { reason: { text: string; html?: string } }
  ): Promise<InspectionResponse> {
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}/reject`, data, {
      formId: `reject-inspection-${iuid}`,
    });
  }

  async acknowledgeInspection(
    cuid: string,
    iuid: string
  ): Promise<InspectionResponse> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${iuid}/acknowledge`,
      {},
      {
        formId: `acknowledge-inspection-${iuid}`,
      }
    );
  }

  async disputeInspection(
    cuid: string,
    iuid: string,
    data: IDisputeInspection
  ): Promise<InspectionResponse> {
    return axios.patch(`${this.baseUrl}/${cuid}/${iuid}/dispute`, data, {
      formId: `dispute-inspection-${iuid}`,
    });
  }

  async cancelInspection(
    cuid: string,
    iuid: string
  ): Promise<InspectionResponse> {
    return axios.patch(
      `${this.baseUrl}/${cuid}/${iuid}/cancel`,
      {},
      {
        formId: `cancel-inspection-${iuid}`,
      }
    );
  }

  async deleteInspection(cuid: string, iuid: string): Promise<AxiosResponse> {
    return axios.delete(`${this.baseUrl}/${cuid}/${iuid}`, undefined, {
      formId: `delete-inspection-${iuid}`,
    });
  }

  async addNote(
    cuid: string,
    iuid: string,
    data: { note: string; html?: string }
  ): Promise<InspectionResponse> {
    return axios.post(`${this.baseUrl}/${cuid}/${iuid}/notes`, data, {
      formId: `add-inspection-note-${iuid}`,
    });
  }

  /**
   * Returns the stored report ("ready", signed link) or starts one ("pending"). A pending report
   * is made in the background; the requester gets an `inspection` resource-event and an
   * in-app notification when it's done.
   */
  async generateReport(
    cuid: string,
    iuid: string,
    includePhotos = true
  ): Promise<{
    success: boolean;
    data: {
      status: "ready" | "pending";
      url: string;
      filename: string;
      fileSize?: number;
    };
    message?: string;
  }> {
    return axios.post(
      `${this.baseUrl}/${cuid}/${iuid}/report`,
      {},
      {
        // The API reads these from the query string
        params: { includePhotos },
        formId: `generate-inspection-report-${iuid}`,
      }
    );
  }

  async triggerAIAnalysis(
    cuid: string,
    iuid: string
  ): Promise<InspectionResponse> {
    return axios.post(
      `${this.baseUrl}/${cuid}/${iuid}/ai-analysis`,
      {},
      {
        formId: `trigger-ai-analysis-${iuid}`,
      }
    );
  }
}

export const inspectionService = new InspectionService();

import axios from "@configs/axios";
import { buildNestedQuery } from "@utils/helpers";
import { NestedQueryParams } from "@src/interfaces";
import { prepareRequestData } from "@utils/formDataTransformer";
import {
  IServerResponseWithPagination,
  IServerResponse,
  PaginationQuery,
} from "@interfaces/utils.interface";
import {
  EditPropertyFormValues,
  ClientPropertyResponse,
  IPropertyFilterParams,
  PropertyFormValues,
  IPropertyDocument,
} from "@interfaces/property.interface";

class PropertyService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/properties`;

  constructor() {}

  async createProperty(
    cuid: string,
    propertyData: Partial<PropertyFormValues>
  ) {
    try {
      const { data: requestData, headers } = prepareRequestData(propertyData);

      const config = {
        ...this.axiosConfig,
        formId: "create-property",
        headers: { ...headers },
      };

      const result = await axios.post(
        `${this.baseUrl}/${cuid}/add_property`,
        requestData,
        config
      );
      return result;
    } catch (error) {
      console.error("Error creating property:", error);
      throw error;
    }
  }

  async validatePropertiesCSV(cuid: string, file: File) {
    const formData = new FormData();
    formData.append("csv_file", file);
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/validate_csv`,
        formData,
        {
          formId: "validate-properties-csv",
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      return result;
    } catch (error) {
      console.error("Error validating properties CSV:", error);
      throw error;
    }
  }

  async addMultipleProperties(cuid: string, file: File) {
    const formData = new FormData();
    formData.append("csv_file", file);
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/import_properties_csv`,
        formData,
        {
          formId: "import-properties-csv",
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      return result;
    } catch (error) {
      console.error("Error creating property:", error);
      throw error;
    }
  }

  async getClientProperties(cuid: string, params?: NestedQueryParams) {
    try {
      const queryString = buildNestedQuery(params || {});
      let url = `${this.baseUrl}/${cuid}/client_properties`;
      if (queryString) {
        url += `?${queryString}`;
      }

      const result = await axios.get<
        IServerResponseWithPagination<IPropertyDocument[]>
      >(url, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching client properties:", error);
      throw error;
    }
  }

  async getPendingApprovals(cuid: string, params?: NestedQueryParams) {
    try {
      const queryString = buildNestedQuery(params || {});
      let url = `${this.baseUrl}/${cuid}/properties/pending`;
      if (queryString) {
        url += `?${queryString}`;
      }

      const result = await axios.get<
        IServerResponseWithPagination<IPropertyDocument[]>
      >(url, this.axiosConfig);
      return result.data;
    } catch (error) {
      console.error("Error fetching pending approvals:", error);
      throw error;
    }
  }

  async approveProperty(cuid: string, pid: string, notes?: string) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/properties/${pid}/approve`,
        { notes },
        { ...this.axiosConfig, formId: `approve-property-${pid}` }
      );
      return result;
    } catch (error) {
      console.error("Error approving property:", error);
      throw error;
    }
  }

  async rejectProperty(cuid: string, pid: string, reason: string) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/properties/${pid}/reject`,
        { reason },
        { ...this.axiosConfig, formId: `reject-property-${pid}` }
      );
      return result;
    } catch (error) {
      console.error("Error rejecting property:", error);
      throw error;
    }
  }

  async bulkApproveProperties(cuid: string, propertyIds: string[]) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/properties/bulk-approve`,
        { propertyIds },
        { ...this.axiosConfig, formId: "bulk-approve-properties" }
      );
      return result;
    } catch (error) {
      console.error("Error bulk approving properties:", error);
      throw error;
    }
  }

  async bulkRejectProperties(
    cuid: string,
    propertyIds: string[],
    reason: string
  ) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/properties/bulk-reject`,
        { propertyIds, reason },
        { ...this.axiosConfig, formId: "bulk-reject-properties" }
      );
      return result;
    } catch (error) {
      console.error("Error bulk rejecting properties:", error);
      throw error;
    }
  }

  async getClientProperty(
    cuid: string,
    propertyPid: string,
    include?: string[]
  ): Promise<ClientPropertyResponse> {
    try {
      const queryParams = new URLSearchParams();
      if (include && include.length > 0) {
        queryParams.append("include", include.join(","));
      }

      let url = `${this.baseUrl}/${cuid}/client_property/${propertyPid}`;
      if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }

      const result = await axios.get<IServerResponse<ClientPropertyResponse>>(
        url,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching client property:", error);
      throw error;
    }
  }

  async getPropertyFormMetaData(formType: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/property_form_metadata?formType=${formType}`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching static property form config:", error);
      throw error;
    }
  }

  async getAllStaticData() {
    try {
      const result = await axios.get(
        `${this.baseUrl}/property_form_metadata`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching all static data:", error);
      throw error;
    }
  }

  async updateClientProperty(
    cuid: string,
    pid: string,
    propertyData: Partial<EditPropertyFormValues>
  ) {
    try {
      const { data: requestData, headers } = prepareRequestData(propertyData);

      const config = {
        ...this.axiosConfig,
        formId: `update-property-${pid}`,
        headers: { ...headers },
      };
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/client_properties/${pid}`,
        requestData,
        config
      );
      return result;
    } catch (error) {
      console.error("Error updating client property:", error);
      throw error;
    }
  }

  async deleteClientProperty(cuid: string, pids: string[]) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/delete_properties`,
        { pids },
        { ...this.axiosConfig, formId: "delete-properties" }
      );
      return result;
    } catch (error) {
      console.error("Error updating client property:", error);
      throw error;
    }
  }

  async assignStaff(cuid: string, pid: string, userId: string) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/client_properties/${pid}/assign_staff`,
        { userId },
        { ...this.axiosConfig, formId: `assign-staff-${pid}-${userId}` }
      );
      return result;
    } catch (error) {
      console.error("Error assigning staff:", error);
      throw error;
    }
  }

  async unassignStaff(cuid: string, pid: string, userId: string) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/client_properties/${pid}/unassign_staff`,
        { userId },
        { ...this.axiosConfig, formId: `unassign-staff-${pid}-${userId}` }
      );
      return result;
    } catch (error) {
      console.error("Error unassigning staff:", error);
      throw error;
    }
  }

  private buildQueryString(
    data: Partial<IPropertyFilterParams>,
    pagination: PaginationQuery
  ) {
    const params = new URLSearchParams({
      page: pagination.page.toString(),
      limit: pagination.limit.toString(),
      ...(pagination.order && { order: pagination.order }),
      ...(pagination.sortBy && { sortBy: pagination.sortBy }),
    });

    if (Object.keys(data).length === 0) return params.toString();
    const filterEntries: [string, string | number | null | undefined][] = [
      ["propertyType", data.propertyType],
      ["operationalStatus", data.operationalStatus],
      ["occupancyStatus", data.occupancyStatus],
      ["minPrice", data.minPrice],
      ["maxPrice", data.maxPrice],
      ["searchTerm", data.searchTerm],
      ["minArea", data.minArea],
      ["maxArea", data.maxArea],
      ["minYear", data.minYear],
      ["maxYear", data.maxYear],
    ];

    filterEntries.forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value.toString());
      }
    });

    return params.toString();
  }
}

export const propertyService = new PropertyService();

import axios from "@configs/axios";
import { buildNestedQuery } from "@utils/helpers";
import { UnitFormValues, IUnit } from "@interfaces/unit.interface";
import {
  CsvImportFieldsResponse,
  CsvJobStartResult,
} from "@interfaces/csv.interface";
import {
  IServerResponseWithPagination,
  NestedQueryParams,
  IServerResponse,
} from "@interfaces/utils.interface";

export interface ICreateUnitsRequest {
  units: UnitFormValues[];
}

export interface IUpdateUnitRequest extends Partial<UnitFormValues> {
  unitId: string;
  propertyId: string;
}

export interface IArchiveUnitsRequest {
  unitIds: string[];
}

class PropertyUnitService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/properties`;

  constructor() {}

  async createUnits(cuid: string, pid: string, data: ICreateUnitsRequest) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/${pid}/units/`,
        data,
        { ...this.axiosConfig, formId: "create-units" }
      );
      return result;
    } catch (error) {
      console.error("Error creating units:", error);
      throw error;
    }
  }

  private buildCsvFormData(
    csvFile: File,
    columnMapping?: Record<string, string>
  ) {
    const formData = new FormData();
    formData.append("csv_file", csvFile);
    if (columnMapping) {
      formData.append("columnMapping", JSON.stringify(columnMapping));
    }
    return formData;
  }

  // Unit CSV runs in the request: the body carries the finished counts instead of a processId
  async validateUnitsCsv(
    cuid: string,
    pid: string,
    csvFile: File,
    columnMapping?: Record<string, string>
  ): Promise<CsvJobStartResult> {
    try {
      return await axios.post(
        `${this.baseUrl}/${cuid}/${pid}/units/csv/validate`,
        this.buildCsvFormData(csvFile, columnMapping),
        {
          headers: { "Content-Type": "multipart/form-data" },
          formId: "validate-units-csv",
        }
      );
    } catch (error) {
      console.error("Error validating units CSV:", error);
      throw error;
    }
  }

  async importUnitsCsv(
    cuid: string,
    pid: string,
    csvFile: File,
    columnMapping?: Record<string, string>
  ): Promise<CsvJobStartResult> {
    try {
      return await axios.post(
        `${this.baseUrl}/${cuid}/${pid}/units/csv/import`,
        this.buildCsvFormData(csvFile, columnMapping),
        {
          headers: { "Content-Type": "multipart/form-data" },
          formId: "import-units-csv",
        }
      );
    } catch (error) {
      console.error("Error importing units CSV:", error);
      throw error;
    }
  }

  async getUnitCsvImportFields(
    cuid: string,
    pid: string
  ): Promise<CsvImportFieldsResponse> {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/${pid}/units/csv/import-fields`
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching unit CSV import fields:", error);
      throw error;
    }
  }

  async getPropertyUnits(
    cuid: string,
    pid: string,
    params?: NestedQueryParams
  ) {
    try {
      const queryString = buildNestedQuery(params || {});
      let url = `${this.baseUrl}/${cuid}/${pid}/units`;
      if (queryString) {
        url += `?${queryString}`;
      }

      const result = await axios.get<IServerResponseWithPagination<IUnit[]>>(
        url,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching property units:", error);
      throw error;
    }
  }

  async getUnit(cuid: string, pid: string, unitId: string): Promise<IUnit> {
    try {
      const result = await axios.get<IServerResponse<IUnit>>(
        `${this.baseUrl}/${cuid}/${pid}/units/${unitId}`,
        this.axiosConfig
      );
      return result.data;
    } catch (error) {
      console.error("Error fetching unit:", error);
      throw error;
    }
  }

  async updateUnit(cuid: string, pid: string, data: UnitFormValues) {
    try {
      const { puid } = data;
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${pid}/units/${puid}`,
        data,
        { ...this.axiosConfig, formId: `update-unit-${puid}` }
      );
      return result;
    } catch (error) {
      console.error("Error updating unit:", error);
      throw error;
    }
  }

  async approveUnitChanges(
    cuid: string,
    pid: string,
    puid: string,
    notes?: string
  ) {
    try {
      const result = await axios.post<IServerResponse<IUnit>>(
        `${this.baseUrl}/${cuid}/${pid}/units/${puid}/approve`,
        { notes },
        { ...this.axiosConfig, formId: `approve-unit-${puid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error approving unit changes:", error);
      throw error;
    }
  }

  async rejectUnitChanges(
    cuid: string,
    pid: string,
    puid: string,
    reason: string
  ) {
    try {
      const result = await axios.post<IServerResponse<IUnit>>(
        `${this.baseUrl}/${cuid}/${pid}/units/${puid}/reject`,
        { reason },
        { ...this.axiosConfig, formId: `reject-unit-${puid}` }
      );
      return result.data;
    } catch (error) {
      console.error("Error rejecting unit changes:", error);
      throw error;
    }
  }

  async archiveUnits(cuid: string, pid: string, data: IArchiveUnitsRequest) {
    try {
      const result = await axios.patch(
        `${this.baseUrl}/${cuid}/${pid}/units/archive`,
        data,
        { ...this.axiosConfig, formId: "archive-units" }
      );
      return result;
    } catch (error) {
      console.error("Error archiving units:", error);
      throw error;
    }
  }

  async deleteUnit(cuid: string, pid: string, unitId: string) {
    try {
      const result = await axios.delete(
        `${this.baseUrl}/${cuid}/${pid}/units/${unitId}`,
        undefined,
        { ...this.axiosConfig, formId: `delete-unit-${unitId}` }
      );
      return result;
    } catch (error) {
      console.error("Error deleting unit:", error);
      throw error;
    }
  }
}

export const propertyUnitService = new PropertyUnitService();

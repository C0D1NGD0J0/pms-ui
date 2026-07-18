import axios from "@configs/axios";

export interface ITemplateMetadata {
  templateType: string;
  displayName: string;
  description: string;
  htmlContent: string;
  textContent: string;
  layout: {
    htmlLayout: string;
    textLayout: string;
  };
  requiredVariables: string[];
  optionalVariables: string[];
  supportsCustomMessage: boolean;
}

export interface ITemplateListItem {
  templateType: string;
  displayName: string;
  description: string;
}

export interface IAdminTemplateListItem {
  templateType: string;
  displayName: string;
  description: string;
  category: string;
}

class EmailTemplateService {
  private axiosConfig = {};
  private readonly baseUrl = `/api/v1/email-templates`;

  constructor() {}

  async getTemplateList(cuid: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/`,
        undefined,
        this.axiosConfig
      );
      return result.data.data;
    } catch (error) {
      console.error("Error fetching template list:", error);
      throw error;
    }
  }

  async getTemplateMetadata(cuid: string, templateType: string) {
    try {
      const result = await axios.get(
        `${this.baseUrl}/${cuid}/${templateType}`,
        undefined,
        this.axiosConfig
      );
      return result.data.data;
    } catch (error) {
      console.error("Error fetching template metadata:", error);
      throw error;
    }
  }

  async renderTemplate(
    cuid: string,
    templateType: string,
    templateVariables: Record<string, any>
  ) {
    try {
      const result = await axios.post(
        `${this.baseUrl}/${cuid}/${templateType}/render`,
        templateVariables,
        { ...this.axiosConfig, formId: "render-email-template" }
      );

      const responseData = result.data;

      const renderedHtml =
        responseData.data?.renderedHtml || responseData.renderedHtml;
      const renderedText =
        responseData.data?.renderedText || responseData.renderedText;

      if (!renderedHtml) {
        throw new Error(
          `Template rendering failed: ${
            responseData.error || "missing renderedHtml in response"
          }. Got: ${JSON.stringify(responseData)}`
        );
      }

      return { renderedHtml, renderedText };
    } catch (error) {
      console.error("Error rendering template:", error);
      if (error instanceof Error) {
        throw new Error(
          `Template rendering failed for ${templateType}: ${error.message}`
        );
      }

      throw error;
    }
  }

  // ── Admin dev endpoints (ROOT_ADMIN only) ──────────────────

  async getAdminTemplateList(): Promise<IAdminTemplateListItem[]> {
    const resp = await axios
      .getInstance()
      .get("/api/v1/admin/dev/email-templates");
    return resp?.data?.data ?? [];
  }

  async getAdminTemplatePreview(
    templateType: string
  ): Promise<{ renderedHtml: string; templateType: string }> {
    const resp = await axios
      .getInstance()
      .get(`/api/v1/admin/dev/email-templates/${templateType}/preview`);
    return resp?.data?.data ?? { renderedHtml: "", templateType };
  }
}

export const emailTemplateService = new EmailTemplateService();

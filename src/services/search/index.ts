import axios from "@configs/axios";
import { IGlobalSearchResponse } from "@interfaces/search.interface";

class SearchService {
  private readonly baseUrl = `/api/v1/search`;

  async globalSearch(cuid: string, q: string): Promise<IGlobalSearchResponse> {
    const response = await axios.get<{
      success: boolean;
      data: IGlobalSearchResponse;
    }>(`${this.baseUrl}/${cuid}`, { q });
    return response.data;
  }
}

export const searchService = new SearchService();

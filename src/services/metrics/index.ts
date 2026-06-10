import axios from "@configs/axios";
import { IDashboardStats } from "@interfaces/metrics.interface";

class MetricsService {
  private readonly baseUrl = `/api/v1/metrics`;

  async getDashboardStats(cuid: string): Promise<IDashboardStats> {
    const response = await axios.get<{
      success: boolean;
      data: IDashboardStats;
    }>(`${this.baseUrl}/${cuid}/dashboard`);
    return response.data;
  }
}

export const metricsService = new MetricsService();

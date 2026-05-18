import axios from "@configs/axios";
import {
  CreateExpensePayload,
  ExpenseListResponse,
  ExpenseItem,
  PnLSummary,
} from "@src/interfaces";

class ExpenseService {
  private readonly baseUrl = `/api/v1/expenses`;

  async listExpenses(
    cuid: string,
    filters?: {
      propertyId?: string;
      category?: string;
      from?: string;
      to?: string;
      page?: number;
      limit?: number;
    }
  ): Promise<ExpenseListResponse> {
    const params = new URLSearchParams();
    if (filters?.propertyId) params.append("propertyId", filters.propertyId);
    if (filters?.category) params.append("category", filters.category);
    if (filters?.from) params.append("from", filters.from);
    if (filters?.to) params.append("to", filters.to);
    if (filters?.page) params.append("page", String(filters.page));
    if (filters?.limit) params.append("limit", String(filters.limit));

    const url = `${this.baseUrl}/${cuid}${params.toString() ? `?${params.toString()}` : ""}`;
    return axios.get(url);
  }

  async createExpense(
    cuid: string,
    data: CreateExpensePayload
  ): Promise<{ success: boolean; data: ExpenseItem }> {
    return axios.post(`${this.baseUrl}/${cuid}`, data, {
      formId: "create-expense",
    } as any);
  }

  async getExpense(
    cuid: string,
    expuid: string
  ): Promise<{ success: boolean; data: ExpenseItem }> {
    return axios.get(`${this.baseUrl}/${cuid}/${expuid}`);
  }

  async updateExpense(
    cuid: string,
    expuid: string,
    data: Partial<CreateExpensePayload>
  ): Promise<{ success: boolean; data: ExpenseItem }> {
    return axios.patch(`${this.baseUrl}/${cuid}/${expuid}`, data, {
      formId: `update-expense-${expuid}`,
    } as any);
  }

  async deleteExpense(
    cuid: string,
    expuid: string
  ): Promise<{ success: boolean }> {
    return axios.delete(`${this.baseUrl}/${cuid}/${expuid}`, {
      formId: `delete-expense-${expuid}`,
    } as any);
  }

  async getPnLSummary(
    cuid: string,
    from: string,
    to: string
  ): Promise<{ success: boolean; data: PnLSummary }> {
    return axios.get(`${this.baseUrl}/${cuid}/summary`, {
      params: { from, to },
    });
  }
}

export const expenseService = new ExpenseService();

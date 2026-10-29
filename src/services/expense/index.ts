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
      pid?: string;
      category?: string;
      from?: string;
      to?: string;
      page?: number;
      limit?: number;
    }
  ): Promise<ExpenseListResponse> {
    const params = new URLSearchParams();
    if (filters?.pid) params.append("pid", filters.pid);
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

  /** Uploads a receipt (image or PDF, up to 10MB) and attaches it to the expense. */
  async attachReceipt(
    cuid: string,
    expuid: string,
    file: File
  ): Promise<{ success: boolean; message: string }> {
    const formData = new FormData();
    formData.append("receipt.file", file);
    return axios.post(`${this.baseUrl}/${cuid}/${expuid}/receipt`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      formId: `attach-expense-receipt-${expuid}`,
    });
  }

  async deleteExpense(
    cuid: string,
    expuid: string
  ): Promise<{ success: boolean }> {
    return axios.delete(`${this.baseUrl}/${cuid}/${expuid}`, undefined, {
      formId: `delete-expense-${expuid}`,
    });
  }

  async getPnLSummary(
    cuid: string,
    from: string,
    to: string
  ): Promise<{ success: boolean; data: PnLSummary }> {
    return axios.get(`${this.baseUrl}/${cuid}/summary`, { from, to });
  }
}

export const expenseService = new ExpenseService();

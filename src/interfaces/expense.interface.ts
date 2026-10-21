export interface ExpenseItem {
  expuid: string;
  cuid: string;
  pid?: string;
  puid?: string;
  property: {
    pid: string;
    name?: string;
    address?: string | Record<string, string>;
  } | null;
  unit?: { puid: string; unitNumber?: string } | null;
  amount: number;
  currency: string;
  category: string;
  date: string;
  description: string;
  vendor?: string;
  paymentMethod: string;
  notes?: { html: string; text: string };
  receipt?: {
    url: string;
    filename: string;
    key: string;
    uploadedAt: string;
  };
  createdBy?: { uid: string; displayName?: string } | null;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseListResponse {
  success: boolean;
  data: {
    items: ExpenseItem[];
    pagination: {
      total: number;
      currentPage: number;
      totalPages: number;
      perPage: number;
      hasMoreResource: boolean;
    };
  };
  message?: string;
}

export interface CreateExpensePayload {
  pid: string;
  puid?: string;
  amount: number;
  currency?: string;
  category: string;
  date: string;
  description: string;
  vendor?: string;
  paymentMethod: string;
  notes?: { html: string; text: string };
}

export interface PnLPropertyAmount {
  pid?: string;
  name: string;
  amount: number;
}

export interface PnLSummary {
  period: { from: string; to: string };
  byCurrency: Array<{
    currency: string;
    income: {
      total: number;
      byProperty: PnLPropertyAmount[];
    };
    expenses: {
      total: number;
      byCategory: Array<{ category: string; amount: number }>;
      byProperty: PnLPropertyAmount[];
    };
    netIncome: number;
  }>;
}

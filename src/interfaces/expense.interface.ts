export interface ExpenseItem {
  expuid: string;
  clientId: string;
  propertyId:
    | {
        _id: string;
        name: string;
        address?: string | Record<string, string>;
        pid?: string;
      }
    | string;
  unitId?: { _id: string; unitNumber: string; puid?: string } | string | null;
  amount: number;
  currency: string;
  category: string;
  date: string;
  description: string;
  vendor?: string;
  paymentMethod: string;
  notes?: string;
  createdBy?: string | { _id: string; name?: string; email?: string };
  isDeleted: boolean;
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
  propertyId: string;
  unitId?: string;
  amount: number;
  currency?: string;
  category: string;
  date: string;
  description: string;
  vendor?: string;
  paymentMethod: string;
  notes?: string;
}

export interface PnLSummary {
  period: { from: string; to: string };
  income: {
    total: number;
    byProperty: Array<{ propertyId: string; name: string; amount: number }>;
  };
  expenses: {
    total: number;
    byCategory: Array<{ category: string; amount: number }>;
    byProperty: Array<{ propertyId: string; name: string; amount: number }>;
  };
  netIncome: number;
}

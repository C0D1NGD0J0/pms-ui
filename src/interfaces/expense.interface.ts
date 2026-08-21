export interface ExpenseItem {
  expuid: string;
  cuid: string;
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
  notes?: { html: string; text: string };
  receipt?: {
    url: string;
    filename: string;
    key: string;
    uploadedAt: string;
    uploadedBy: string;
  };
  createdBy?:
    | string
    | {
        _id: string;
        email?: string;
        profile?: {
          personalInfo?: { firstName?: string; lastName?: string };
        };
      };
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
  propertyId: string;
  unitId?: string;
  amount: number;
  currency?: string;
  category: string;
  date: string;
  description: string;
  vendor?: string;
  paymentMethod: string;
  notes?: { html: string; text: string };
}

export interface PnLSummary {
  period: { from: string; to: string };
  byCurrency: Array<{
    currency: string;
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
  }>;
}

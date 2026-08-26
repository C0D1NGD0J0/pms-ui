export interface IDashboardPaymentStats {
  totalRevenue: number;
  monthRevenue: number;
  pendingAmount: number;
  overdueCount: number;
  totalCount: number;
  onTimeRate: number;
  avgPaymentDelayDays: number;
}

export interface IDashboardLeaseStats {
  leasesByStatus: {
    draft: number;
    pending_signature: number;
    active: number;
    expired: number;
    terminated: number;
    cancelled: number;
  };
  averageLeaseDuration: number;
  totalMonthlyRent: number;
  expiringIn30Days: number;
  expiringIn60Days: number;
  expiringIn90Days: number;
  occupancyRate: number;
  totalLeases: number;
}

export interface IDashboardPropertyStats {
  total: number;
  propertyCount: number;
  occupied: number;
  vacant: number;
  occupancyRate: number;
}

export interface IDashboardUserStats {
  total: number;
  tenants: number;
  staff: number;
}

export interface IDashboardMaintenanceStats {
  open: number;
  assigned: number;
  inProgress: number;
  awaitingInvoice: number;
  completed: number;
  cancelled: number;
  pending: number;
  avgResolutionDays: number;
  byPriority: Record<string, number>;
  byCategory: Record<string, number>;
}

export interface IDashboardInspectionStats {
  activeCount: number;
  avgCompletionDays: number;
  byType: Record<string, number>;
  inProgress: number;
  scheduled: number;
  submitted: number;
  cancelled: number;
  approved: number;
  rejected: number;
  disputed: number;
}

export interface IDashboardExpenseStats {
  byCurrency: Array<{
    currency: string;
    totalExpenses: number;
    monthExpenses: number;
  }>;
  monthExpenses: number;
  totalExpenses: number;
  totalCount: number;
  netIncomeByCurrency: Array<{ currency: string; netIncome: number }>;
}

export interface IDashboardStats {
  leases: IDashboardLeaseStats;
  payments: IDashboardPaymentStats;
  expenses: IDashboardExpenseStats;
  properties: IDashboardPropertyStats;
  users: IDashboardUserStats;
  maintenance: IDashboardMaintenanceStats;
  inspections: IDashboardInspectionStats;
  primaryCurrency: string;
  generatedAt: string;
}

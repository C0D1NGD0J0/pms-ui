import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { paymentService } from "@services/payment";
import {
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentRecord,
  PaymentStats,
} from "@interfaces/payment.interface";

const STATIC_PAYMENTS: PaymentRecord[] = [
  {
    pytuid: "PYT001",
    cuid: "CLIENT001",
    luid: "LEASE001",
    tenant: {
      uid: "T001",
      fullName: "Marcus Johnson",
      email: "marcus.j@email.com",
    },
    property: {
      pid: "P001",
      name: "Sunset Apartments",
      address: "12 Sunset Blvd, Unit 4A",
    },
    paymentType: PaymentRecordType.RENT,
    baseAmount: 185000,
    processingFee: 2775,
    currency: "USD",
    status: PaymentRecordStatus.PAID,
    invoiceNumber: "INV-2026-0041",
    period: { month: 2, year: 2026 },
    gatewayPaymentId: "in_3PxKz2LkdIwHu7gX0038mN9v",
    paidAt: "2026-02-01T10:22:00Z",
    dueDate: "2026-02-01T00:00:00Z",
    createdAt: "2026-01-25T09:00:00Z",
    updatedAt: "2026-02-01T10:22:00Z",
  },
  {
    pytuid: "PYT002",
    cuid: "CLIENT001",
    luid: "LEASE002",
    tenant: {
      uid: "T002",
      fullName: "Priya Sharma",
      email: "priya.sharma@email.com",
    },
    property: {
      pid: "P001",
      name: "Sunset Apartments",
      address: "12 Sunset Blvd, Unit 7B",
    },
    paymentType: PaymentRecordType.RENT,
    baseAmount: 210000,
    processingFee: 3150,
    currency: "USD",
    status: PaymentRecordStatus.PENDING,
    invoiceNumber: "INV-2026-0042",
    period: { month: 2, year: 2026 },
    dueDate: "2026-02-01T00:00:00Z",
    createdAt: "2026-01-25T09:00:00Z",
    updatedAt: "2026-01-25T09:00:00Z",
  },
  {
    pytuid: "PYT003",
    cuid: "CLIENT001",
    luid: "LEASE003",
    tenant: {
      uid: "T003",
      fullName: "Daniel Okafor",
      email: "d.okafor@email.com",
    },
    property: {
      pid: "P002",
      name: "Riverside Lofts",
      address: "88 River Lane, Unit 2C",
    },
    paymentType: PaymentRecordType.RENT,
    baseAmount: 155000,
    processingFee: 2325,
    currency: "USD",
    status: PaymentRecordStatus.OVERDUE,
    invoiceNumber: "INV-2026-0038",
    period: { month: 1, year: 2026 },
    dueDate: "2026-01-01T00:00:00Z",
    notes: "Tenant contacted – payment expected by end of week.",
    createdAt: "2025-12-26T09:00:00Z",
    updatedAt: "2026-01-15T14:10:00Z",
  },
  {
    pytuid: "PYT004",
    cuid: "CLIENT001",
    luid: "LEASE004",
    tenant: {
      uid: "T004",
      fullName: "Sophie Laurent",
      email: "sophie.l@email.com",
    },
    property: {
      pid: "P002",
      name: "Riverside Lofts",
      address: "88 River Lane, Unit 5A",
    },
    paymentType: PaymentRecordType.MAINTENANCE,
    baseAmount: 45000,
    processingFee: 675,
    currency: "USD",
    status: PaymentRecordStatus.PAID,
    invoiceNumber: "INV-2026-0039",
    paidAt: "2026-01-18T15:30:00Z",
    dueDate: "2026-01-20T00:00:00Z",
    createdAt: "2026-01-10T09:00:00Z",
    updatedAt: "2026-01-18T15:30:00Z",
  },
  {
    pytuid: "PYT005",
    cuid: "CLIENT001",
    luid: "LEASE003",
    tenant: {
      uid: "T003",
      fullName: "Daniel Okafor",
      email: "d.okafor@email.com",
    },
    property: {
      pid: "P002",
      name: "Riverside Lofts",
      address: "88 River Lane, Unit 2C",
    },
    paymentType: PaymentRecordType.LATE_FEE,
    baseAmount: 7500,
    processingFee: 0,
    currency: "USD",
    status: PaymentRecordStatus.FAILED,
    invoiceNumber: "INV-2026-0043",
    dueDate: "2026-01-15T00:00:00Z",
    createdAt: "2026-01-15T09:00:00Z",
    updatedAt: "2026-01-15T09:30:00Z",
  },
  {
    pytuid: "PYT006",
    cuid: "CLIENT001",
    luid: "LEASE005",
    tenant: {
      uid: "T005",
      fullName: "Aisha Nkemdirim",
      email: "aisha.n@email.com",
    },
    property: {
      pid: "P003",
      name: "Harbor View Condos",
      address: "5 Harbor St, Unit 10D",
    },
    paymentType: PaymentRecordType.RENT,
    baseAmount: 320000,
    processingFee: 4800,
    currency: "USD",
    status: PaymentRecordStatus.PAID,
    invoiceNumber: "INV-2026-0040",
    period: { month: 2, year: 2026 },
    gatewayPaymentId: "in_3PxKz2LkdIwHu7gX0041mN2q",
    paidAt: "2026-01-31T08:45:00Z",
    dueDate: "2026-02-01T00:00:00Z",
    refundedAt: "2026-02-05T12:00:00Z",
    refundAmount: 32000,
    createdAt: "2026-01-25T09:00:00Z",
    updatedAt: "2026-02-05T12:00:00Z",
  },
];

const STATIC_STATS: PaymentStats = {
  expectedRevenue: 937500,
  collected: 660000,
  pending: 210000,
  overdue: 162500,
  collectionRate: 70,
  currency: "USD",
};

export const usePayments = (cuid: string) => {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const {
    data: paymentsData,
    isLoading: isLoadingPayments,
    refetch,
  } = useQuery({
    queryKey: [
      `/payments/${cuid}`,
      cuid,
      page,
      limit,
      searchTerm,
      statusFilter,
    ],
    queryFn: async () => {
      const filters: any = { page, limit };
      if (searchTerm) filters.searchTerm = searchTerm;
      if (statusFilter && statusFilter !== "all") filters.status = statusFilter;
      return await paymentService.listPayments(cuid, filters);
    },
    enabled: !!cuid,
    throwOnError: false,
    meta: { onError: (err: unknown) => console.error("[payments] list query failed:", err) },
  });

  const { data: statsData, isLoading: isLoadingStats } = useQuery({
    queryKey: [`/payments/${cuid}/stats`, cuid],
    queryFn: async () => await paymentService.getPaymentStats(cuid),
    enabled: !!cuid,
    throwOnError: false,
    meta: { onError: (err: unknown) => console.error("[payments] stats query failed:", err) },
  });

  const payments = useMemo(
    () =>
      paymentsData?.data?.payments?.length
        ? paymentsData.data.payments
        : STATIC_PAYMENTS,
    [paymentsData]
  );

  const stats: PaymentStats | null = useMemo(
    () => statsData?.data || STATIC_STATS,
    [statsData]
  );

  const totalCount = useMemo(
    () => paymentsData?.data?.pagination?.total || 0,
    [paymentsData]
  );

  const pagination = useMemo(
    () => ({
      current: page,
      pageSize: limit,
      total: totalCount,
      onChange: (newPage: number) => setPage(newPage),
    }),
    [page, limit, totalCount]
  );

  const filterOptions = useMemo(
    () => [
      { label: "All Payments", value: "all" },
      { label: "Pending", value: PaymentRecordStatus.PENDING },
      { label: "Overdue", value: PaymentRecordStatus.OVERDUE },
      { label: "Paid", value: PaymentRecordStatus.PAID },
      { label: "Failed", value: PaymentRecordStatus.FAILED },
      { label: "Cancelled", value: PaymentRecordStatus.CANCELLED },
    ],
    []
  );

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const handleFilterChange = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleSortDirectionChange = (direction: "asc" | "desc") => {
    setSortDirection(direction);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  return {
    payments,
    stats,
    isLoading: isLoadingPayments || isLoadingStats,
    isLoadingPayments,
    isLoadingStats,
    pagination,
    filterOptions,
    searchTerm,
    statusFilter,
    sortDirection,
    totalCount,
    handleSearchChange,
    handleFilterChange,
    handleSortDirectionChange,
    handlePageChange,
    refetch,
  };
};

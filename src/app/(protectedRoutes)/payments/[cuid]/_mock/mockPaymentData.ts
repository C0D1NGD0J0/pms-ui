/**
 * Mock payment data for UI development/preview.
 * Toggle USE_MOCK in the hooks to enable/disable.
 *
 * All monetary values are in cents (e.g. 150000 = $1,500.00).
 */
import {
  PaymentListResponse,
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentListItem,
  PaymentMethod,
  PaymentRecord,
  PaymentStats,
} from "@interfaces/payment.interface";

export const MOCK_PAYMENT_LIST_ITEMS: PaymentListItem[] = [
  {
    pytuid: "pytuid_001",
    tenant: { fullName: "James Wilson", email: "j.wilson@email.com" },
    property: "Sunrise Apartments",
    amount: 150000,
    baseAmount: 150000,
    processingFee: 4350,
    status: PaymentRecordStatus.PENDING,
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.ONLINE,
    dueDate: "2026-04-01T00:00:00.000Z",
    period: { month: 4, year: 2026 },
  },
  {
    pytuid: "pytuid_002",
    tenant: { fullName: "Sarah Chen", email: "sarah.chen@protonmail.com" },
    property: "Oakwood Heights",
    amount: 200000,
    baseAmount: 200000,
    processingFee: 5800,
    status: PaymentRecordStatus.OVERDUE,
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.ONLINE,
    dueDate: "2026-02-01T00:00:00.000Z",
    period: { month: 2, year: 2026 },
  },
  {
    pytuid: "pytuid_003",
    tenant: { fullName: "Michael Torres", email: "m.torres@gmail.com" },
    property: "The Grand Complex",
    amount: 180000,
    baseAmount: 180000,
    processingFee: 5220,
    status: PaymentRecordStatus.PAID,
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.ONLINE,
    dueDate: "2026-01-01T00:00:00.000Z",
    paidAt: "2025-12-30T14:32:00.000Z",
    period: { month: 1, year: 2026 },
  },
  {
    pytuid: "pytuid_004",
    tenant: { fullName: "Emily Davis", email: "emily.davis@outlook.com" },
    property: "Riverside Condos",
    amount: 120000,
    baseAmount: 120000,
    processingFee: 3480,
    status: PaymentRecordStatus.PAID,
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    dueDate: "2026-02-15T00:00:00.000Z",
    paidAt: "2026-02-13T10:15:00.000Z",
    period: { month: 2, year: 2026 },
  },
  {
    pytuid: "pytuid_005",
    tenant: { fullName: "Robert Johnson", email: "rjohnson@work.io" },
    property: "Parkview Estate",
    amount: 250000,
    baseAmount: 250000,
    processingFee: 7250,
    status: PaymentRecordStatus.CANCELLED,
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.ONLINE,
    dueDate: "2026-01-20T00:00:00.000Z",
    period: { month: 1, year: 2026 },
  },
  {
    pytuid: "pytuid_006",
    tenant: { fullName: "Lisa Thompson", email: "lthompson@email.com" },
    property: "Cedar Ridge",
    amount: 160000,
    baseAmount: 160000,
    processingFee: 4640,
    status: PaymentRecordStatus.OVERDUE,
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.ONLINE,
    dueDate: "2026-01-01T00:00:00.000Z",
    period: { month: 1, year: 2026 },
  },
  {
    pytuid: "pytuid_007",
    tenant: { fullName: "David Martinez", email: "d.martinez@personal.net" },
    property: "Harbor View",
    amount: 300000,
    baseAmount: 300000,
    processingFee: 8700,
    status: PaymentRecordStatus.PAID,
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.ONLINE,
    dueDate: "2025-12-15T00:00:00.000Z",
    paidAt: "2025-12-14T09:22:00.000Z",
    period: { month: 12, year: 2025 },
  },
  {
    pytuid: "pytuid_008",
    tenant: { fullName: "Jennifer Adams", email: "j.adams@icloud.com" },
    property: "Maple Heights",
    amount: 175000,
    baseAmount: 175000,
    processingFee: 5075,
    status: PaymentRecordStatus.PENDING,
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.ONLINE,
    dueDate: "2026-04-15T00:00:00.000Z",
    period: { month: 4, year: 2026 },
  },
  {
    pytuid: "pytuid_009",
    tenant: { fullName: "Christopher Lee", email: "chris.lee@fastmail.com" },
    property: "Sunset Plaza",
    amount: 25000,
    baseAmount: 25000,
    processingFee: 0,
    status: PaymentRecordStatus.PAID,
    paymentType: PaymentRecordType.MAINTENANCE,
    paymentMethod: PaymentMethod.CASH,
    dueDate: "2026-03-05T00:00:00.000Z",
    paidAt: "2026-03-04T16:45:00.000Z",
  },
  {
    pytuid: "pytuid_010",
    tenant: { fullName: "Amanda White", email: "a.white@email.com" },
    property: "Blue Ridge Apartments",
    amount: 190000,
    baseAmount: 190000,
    processingFee: 5510,
    status: PaymentRecordStatus.REFUNDED,
    paymentType: PaymentRecordType.RENT,
    paymentMethod: PaymentMethod.ONLINE,
    dueDate: "2026-01-10T00:00:00.000Z",
    paidAt: "2026-01-09T11:00:00.000Z",
    period: { month: 1, year: 2026 },
  },
];

export const MOCK_PAYMENT_LIST_RESPONSE: PaymentListResponse = {
  success: true,
  data: {
    items: MOCK_PAYMENT_LIST_ITEMS,
    pagination: {
      total: MOCK_PAYMENT_LIST_ITEMS.length,
      page: 1,
      limit: 10,
      pages: 1,
    },
  },
};

export const MOCK_PAYMENT_STATS: PaymentStats = {
  expectedRevenue: 195000000, // $19,500 total expected
  collected: 87500000, // $8,750 paid (items 3, 4, 7, 9)
  pending: 47000000, // $4,700 pending (items 1, 8)
  overdue: 36000000, // $3,600 overdue (items 2, 6)
  refunded: 19000000, // $1,900 refunded (item 10)
  collectionRate: 45,
  currency: "USD",
};

// Full detail record (for the single-payment page)
export const MOCK_PAYMENT_RECORD: PaymentRecord = {
  pytuid: "pytuid_003",
  cuid: "cuid_mock_001",
  luid: "luid_mock_003",

  tenant: {
    uid: "uid_tenant_003",
    fullName: "Michael Torres",
    email: "m.torres@gmail.com",
    phoneNumber: "+1 (555) 234-5678",
  },

  property: {
    pid: "pid_mock_003",
    name: "The Grand Complex",
    address: "742 Evergreen Terrace, Springfield, IL 62704",
  },

  leaseInfo: {
    leaseUid: "luid_mock_003",
    leaseNumber: "LSE-2025-0042",
    status: "active",
    unitNumber: "3B",
    propertyName: "The Grand Complex",
    propertyType: "apartment",
    propertyStatus: "occupied",
    bedrooms: 2,
    bathrooms: 1,
    address: "742 Evergreen Terrace, Springfield, IL 62704",
    startDate: "2025-01-01T00:00:00.000Z",
    endDate: "2025-12-31T00:00:00.000Z",
    propertyManager: {
      fullName: "Karen Mitchell",
      email: "k.mitchell@grandcomplex.com",
      phoneNumber: "+1 (555) 800-1234",
    },
  },

  paymentType: PaymentRecordType.RENT,
  baseAmount: 18000000, // $1,800.00 (detail page divides by 100 before formatCurrency)
  processingFee: 52200, // $5.22 (processing fee not double-divided in display)
  currency: "USD",
  status: PaymentRecordStatus.PAID,
  invoiceNumber: "INV-2026-000042",
  period: { month: 1, year: 2026 },

  gatewayPaymentId: "pi_3RFx8cAbcDef12345",
  gatewayChargeId: "ch_3RFx8cAbcDef12345",

  paidAt: "2025-12-30T14:32:00.000Z",
  dueDate: "2026-01-01T00:00:00.000Z",

  receipt: {
    url: "https://example.com/receipts/INV-2026-000042.pdf",
    filename: "INV-2026-000042.pdf",
    key: "receipts/cuid_mock_001/INV-2026-000042.pdf",
    uploadedAt: "2025-12-30T14:35:00.000Z",
  },

  notes: [
    {
      note: "Tenant requested early payment for January to avoid being late during holiday travel.",
      author: "Karen Mitchell",
      createdAt: "2025-12-28T09:00:00.000Z",
    },
    {
      note: "Payment confirmed via Stripe. Receipt emailed to tenant automatically.",
      author: "System",
      createdAt: "2025-12-30T14:32:15.000Z",
    },
  ],

  createdAt: "2025-12-15T08:00:00.000Z",
  updatedAt: "2025-12-30T14:35:00.000Z",
};

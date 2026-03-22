/**
 * Central mock data registry.
 * All static/test data lives here — one place to clear before production.
 *
 * ENABLE_MOCK controls whether payment hooks return mock data.
 * To prepare for production:
 *   1. Set ENABLE_MOCK = false
 *   2. Empty any arrays/objects you don't want rendered
 */

import React from "react";
import { InsightCardData } from "@app/(protectedRoutes)/dashboard/interfaces";
import {
  PaymentListResponse,
  PaymentRecordStatus,
  PaymentRecordType,
  PaymentListItem,
  PaymentMethod,
  PaymentRecord,
  PaymentStats,
} from "@interfaces/payment.interface";

import { defaultFormData, properties } from "./properties";

// ─── Global mock toggle ───────────────────────────────────────────────────────
// Set to false before production deployment
export const ENABLE_MOCK = true;

// ─── Shared interfaces ────────────────────────────────────────────────────────

export interface ServiceRequest {
  id: string;
  type: string;
  property: string;
  priority: string;
  status: string;
}

export interface DashboardPayment {
  id: string;
  property: string;
  tenant: string;
  dueDate: string;
  amount: number;
}

export interface LeaseStatus {
  id: string;
  property: string;
  tenant: string;
  endDate: string;
  daysRemaining: number;
  status: string;
}

export interface OccupancyData {
  id: string;
  property: string;
  maxAllowedUnits: number;
  occupiedUnits: number;
  occupancyRate: number;
  change: {
    value: number;
    direction: "up" | "down" | "none";
    text: string;
  };
}

export interface MockVendorReview {
  icon: string;
  title: string;
  subtitle: string;
  rating: number;
  reviewText: string;
  actionIcon: string;
}

export interface MockVendorProject {
  id: string;
  project: string;
  property: string;
  date: string;
  status: "completed" | "in-progress" | "available";
  amount: string;
}

export interface MockVendorService {
  id: string;
  service: string;
  category: string;
  rate: string;
  availability: string;
  responseTime: string;
}

// ─── Dashboard data ───────────────────────────────────────────────────────────

const priorityData = [
  { name: "High", value: 25 },
  { name: "Medium", value: 35 },
  { name: "Low", value: 40 },
];

const serviceTypeData = [
  { name: "Plumbing", value: 35 },
  { name: "Electrical", value: 24 },
  { name: "HVAC", value: 18 },
  { name: "Appliance", value: 15 },
  { name: "Other", value: 8 },
];

const statusFilterOptions = [
  { label: "All", value: "all" },
  { label: "Vacant", value: "vacant" },
  { label: "Rented", value: "rented" },
];

const filterOptions = [
  { label: "All", value: "all" },
  { label: ">90%", value: "high" },
  { label: "80-90%", value: "medium" },
  { label: "<80%", value: "low" },
];

const insightCards: InsightCardData[] = [
  {
    id: "properties",
    label: "Properties",
    value: 12,
    icon: <i className="bx bx-building-house"></i>,
    trend: { value: "8%", direction: "up", period: "vs last month" },
  },
  {
    id: "tenants",
    label: "Tenants",
    value: 32,
    icon: <i className="bx bx-building-house"></i>,
    trend: { value: "12%", direction: "up", period: "vs last month" },
  },
  {
    id: "service-requests",
    label: "Service Requests",
    value: 12,
    icon: <i className="bx bx-help-circle"></i>,
    description: (
      <>
        <i className="bx bx-time"></i> 2 mins ago
      </>
    ),
  },
  {
    id: "recent-payment",
    label: "Recent Payment",
    value: "$2,800.00",
    icon: <i className="bx bx-money"></i>,
    description: (
      <>
        <i className="bx bx-time"></i> 45mins ago
      </>
    ),
  },
];

const serviceRequests: ServiceRequest[] = [
  { id: "1", type: "Plumbing", property: "26 Wellington Ave, New York.", priority: "low", status: "closed" },
  { id: "2", type: "Plumbing", property: "26 Wellington Ave, New York.", priority: "urgent", status: "closed" },
  { id: "3", type: "Plumbing", property: "26 Wellington Ave, New York.", priority: "low", status: "resolved" },
  { id: "4", type: "Plumbing", property: "26 Wellington Ave, New York.", priority: "urgent", status: "open" },
];

const dashboardPayments: DashboardPayment[] = [
  { id: "1", property: "26 Wellington Ave, New York.", tenant: "Tom Jones", dueDate: "12/09/2023", amount: 1900.0 },
  { id: "2", property: "26 Wellington Ave, New York.", tenant: "Tom Jones", dueDate: "12/09/2023", amount: 1900.0 },
  { id: "3", property: "26 Wellington Ave, New York.", tenant: "Tom Jones", dueDate: "12/09/2023", amount: 1900.0 },
  { id: "4", property: "26 Wellington Ave, New York.", tenant: "Tom Jones", dueDate: "12/09/2023", amount: 1900.0 },
];

const leaseStatuses: LeaseStatus[] = [
  { id: "1", property: "26 Wellington Ave, New York.", tenant: "Tom Jones", endDate: "12/09/2023", daysRemaining: 14, status: "Pending" },
  { id: "2", property: "45 Central Park, New York.", tenant: "Sarah Williams", endDate: "15/09/2023", daysRemaining: 17, status: "Confirmed" },
  { id: "3", property: "112 Broadway St, New York.", tenant: "Michael Chen", endDate: "30/09/2023", daysRemaining: 32, status: "Not Renewing" },
  { id: "4", property: "8 Madison Ave, New York.", tenant: "Emily Johnson", endDate: "05/10/2023", daysRemaining: 37, status: "Not Started" },
];

const occupancyData: OccupancyData[] = [
  { id: "1", property: "Wellington Apartments", maxAllowedUnits: 24, occupiedUnits: 22, occupancyRate: 92, change: { value: 4, direction: "up", text: "↑ 4%" } },
  { id: "2", property: "Brookside Residences", maxAllowedUnits: 36, occupiedUnits: 34, occupancyRate: 94, change: { value: 2, direction: "up", text: "↑ 2%" } },
  { id: "3", property: "Highland Towers", maxAllowedUnits: 18, occupiedUnits: 15, occupancyRate: 83, change: { value: 5, direction: "down", text: "↓ 5%" } },
  { id: "4", property: "Cedar Park Homes", maxAllowedUnits: 12, occupiedUnits: 11, occupancyRate: 92, change: { value: 0, direction: "none", text: "No change" } },
  { id: "5", property: "Riverview Condos", maxAllowedUnits: 20, occupiedUnits: 19, occupancyRate: 95, change: { value: 5, direction: "up", text: "↑ 5%" } },
  { id: "6", property: "Parkside Apartments", maxAllowedUnits: 40, occupiedUnits: 35, occupancyRate: 88, change: { value: 3, direction: "up", text: "↑ 3%" } },
  { id: "7", property: "Maple Grove Residences", maxAllowedUnits: 16, occupiedUnits: 13, occupancyRate: 81, change: { value: 6, direction: "down", text: "↓ 6%" } },
  { id: "8", property: "Oakwood Estates", maxAllowedUnits: 28, occupiedUnits: 26, occupancyRate: 93, change: { value: 1, direction: "up", text: "↑ 1%" } },
];

// ─── Payment mock data ────────────────────────────────────────────────────────
// All monetary values in cents (150000 = $1,500.00)

const paymentListItems: PaymentListItem[] = [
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

const paymentListResponse: PaymentListResponse = {
  success: true,
  data: {
    items: paymentListItems,
    pagination: {
      total: paymentListItems.length,
      page: 1,
      limit: 10,
      pages: 1,
    },
  },
};

const paymentStats: PaymentStats = {
  expectedRevenue: 195000000,
  collected: 87500000,
  pending: 47000000,
  overdue: 36000000,
  refunded: 19000000,
  collectionRate: 45,
  currency: "USD",
};

const paymentDetailRecord: PaymentRecord = {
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
  baseAmount: 18000000,
  processingFee: 52200,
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

// ─── Vendor fallback data ─────────────────────────────────────────────────────

const vendorDefaultReviews: MockVendorReview[] = [
  {
    icon: "bx-user",
    title: "Property Manager",
    subtitle: "Recent Project",
    rating: 5,
    reviewText: "Excellent work and professional service. The team was efficient and completed the project on time.",
    actionIcon: "bx-chevron-right",
  },
  {
    icon: "bx-building",
    title: "Building Management",
    subtitle: "Maintenance Service",
    rating: 4,
    reviewText: "Quick response time and quality work. Very satisfied with the service provided.",
    actionIcon: "bx-chevron-right",
  },
];

const vendorDefaultProject: MockVendorProject = {
  id: "project-default",
  project: "General Maintenance Projects",
  property: "Various Properties",
  date: "Ongoing",
  status: "available",
  amount: "Contact for Quote",
};

const vendorDefaultService: MockVendorService = {
  id: "service-default",
  service: "General Maintenance",
  category: "General",
  rate: "Contact for Quote",
  availability: "Business Hours",
  responseTime: "Same Day",
};

// ─── Main MOCK_DATA export ────────────────────────────────────────────────────

export const MOCK_DATA = {
  dashboard: {
    priorityData,
    serviceTypeData,
    statusFilterOptions,
    filterOptions,
    insightCards,
    serviceRequests,
    payments: dashboardPayments,
    leaseStatuses,
    occupancyData,
  },
  payments: {
    listItems: paymentListItems,
    listResponse: paymentListResponse,
    stats: paymentStats,
    detailRecord: paymentDetailRecord,
  },
  vendors: {
    trendCards: {
      totalVendors: { value: "4", direction: "up" as const, period: "this quarter" },
      activeVendors: { value: "100%", direction: "up" as const, period: "connected" },
    },
    defaultReviews: vendorDefaultReviews,
    defaultProject: vendorDefaultProject,
    defaultService: vendorDefaultService,
  },
  units: {
    staticTenants: {
      A: "John Doe",
      B: "Available since June 1",
      C: "Kitchen renovation",
      D: "Sarah Smith",
      E: "Mike Johnson",
    } as Record<string, string>,
  },
  properties,
  forms: defaultFormData,
};

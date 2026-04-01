import { useState, useMemo } from "react";
import type {
  MaintenanceListItem,
  MaintenanceStats,
  MRPriority,
  MRCategory,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

export type {
  MaintenanceListItem as MaintenanceRequest,
  MaintenanceStats,
  MRStatus,
  MRPriority,
  MRCategory,
};

const mockStats: MaintenanceStats = {
  total: 54,
  open: 12,
  inProgress: 4,
  completed: 38,
  cancelled: 2,
  pending: 0,
  pendingInvoices: 2,
  byCategory: { plumbing: 14, electrical: 8, hvac: 6, general: 26 },
  byPriority: { urgent: 3, high: 9, medium: 28, low: 14 },
};

const mockRequests: MaintenanceListItem[] = [
  {
    mruid: "MR-ABC123XY",
    title: "Leaking kitchen faucet",
    category: "plumbing",
    priority: "high",
    status: "assigned",
    propertyAddress: "123 Main St, Unit 4B",
    vendorName: "Joe's Plumbing",
    createdAt: "2026-03-20T09:00:00Z",
  },
  {
    mruid: "MR-DEF456ZZ",
    title: "Broken HVAC unit — no heat",
    category: "hvac",
    priority: "urgent",
    status: "in_progress",
    propertyAddress: "55 Oak Avenue, Suite 2",
    vendorName: "CoolAir Services",
    createdAt: "2026-03-22T14:30:00Z",
  },
  {
    mruid: "MR-GHI789AB",
    title: "Faulty electrical outlet in bedroom",
    category: "electrical",
    priority: "medium",
    status: "open",
    propertyAddress: "77 Elm Street, Apt 1",
    vendorName: null,
    createdAt: "2026-03-25T11:00:00Z",
  },
  {
    mruid: "MR-JKL012CD",
    title: "Pest infestation in basement storage",
    category: "pest_control",
    priority: "high",
    status: "open",
    propertyAddress: "200 Birch Lane, Unit B",
    vendorName: null,
    createdAt: "2026-03-26T08:15:00Z",
  },
  {
    mruid: "MR-MNO345EF",
    title: "Broken window latch — unit 3C",
    category: "structural",
    priority: "low",
    status: "completed",
    propertyAddress: "10 Maple Drive, Unit 3C",
    vendorName: "FixIt Handyman",
    createdAt: "2026-03-10T13:00:00Z",
  },
  {
    mruid: "MR-PQR678GH",
    title: "Dishwasher not draining properly",
    category: "appliance",
    priority: "medium",
    status: "assigned",
    propertyAddress: "45 Cedar Road, Unit 7",
    vendorName: "AppliancePro",
    createdAt: "2026-03-24T10:30:00Z",
  },
  {
    mruid: "MR-STU901IJ",
    title: "Water stain on ceiling — possible roof leak",
    category: "structural",
    priority: "urgent",
    status: "open",
    propertyAddress: "88 Willow Court, Penthouse",
    vendorName: null,
    createdAt: "2026-03-28T09:00:00Z",
  },
  {
    mruid: "MR-VWX234KL",
    title: "Paint peeling in hallway",
    category: "cosmetic",
    priority: "low",
    status: "pending",
    propertyAddress: "33 Pine Street, Unit 2A",
    vendorName: null,
    createdAt: "2026-03-27T16:00:00Z",
  },
];

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useMaintenanceList(cuid: string) {
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const requests = useMemo(() => {
    return mockRequests.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (priorityFilter && r.priority !== priorityFilter) return false;
      if (categoryFilter && r.category !== categoryFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = r.title.toLowerCase().includes(q);
        const matchesRef = r.mruid.toLowerCase().includes(q);
        if (!matchesTitle && !matchesRef) return false;
      }
      return true;
    });
  }, [cuid, statusFilter, priorityFilter, categoryFilter, searchQuery]);

  return {
    requests,
    stats: mockStats,
    isLoading: false,
    statusFilter,
    priorityFilter,
    categoryFilter,
    searchQuery,
    handleStatusFilter: setStatusFilter,
    handlePriorityFilter: setPriorityFilter,
    handleCategoryFilter: setCategoryFilter,
    handleSearch: setSearchQuery,
  };
}

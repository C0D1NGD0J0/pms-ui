import { useTableData } from "@components/Table/hook";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

// Tenant-scoped mock data — all entries share the same tenantId
const MOCK_TENANT_INSPECTIONS: IInspection[] = [
  {
    _id: "1",
    iuid: "ins-001",
    cuid: "client-1",
    type: InspectionType.MOVE_IN,
    status: InspectionStatus.SCHEDULED,
    scheduledDate: "2026-07-20T10:00:00Z",
    rooms: [],
    media: [],
    createdBy: "staff-1",
    createdAt: "2026-07-10T08:00:00Z",
    updatedAt: "2026-07-10T08:00:00Z",
    leaseId: {
      _id: "lease-1",
      propertyUnitId: { _id: "u1", unitNumber: "2B" },
    },
    propertyId: {
      _id: "prop-1",
      pid: "prop-1",
      title: "Oakwood Apartments",
      address: { street: "123 Oak St" },
    },
    inspectorId: {
      _id: "staff-1",
      firstName: "James",
      lastName: "Carter",
      email: "james@example.com",
    },
    tenantId: {
      _id: "tenant-1",
      firstName: "John",
      lastName: "Smith",
      email: "john@example.com",
    },
  },
  {
    _id: "2",
    iuid: "ins-002",
    cuid: "client-1",
    type: InspectionType.MOVE_OUT,
    status: InspectionStatus.SUBMITTED,
    scheduledDate: "2026-07-15T14:00:00Z",
    completedDate: "2026-07-15T16:30:00Z",
    submittedAt: "2026-07-15T17:00:00Z",
    overallCondition: ConditionRating.GOOD,
    overallNotes: {
      text: "Unit is in good condition overall. Minor wear in kitchen.",
      html: "Unit is in good condition overall. Minor wear in kitchen.",
    },
    rooms: [],
    media: [],
    createdBy: "staff-2",
    createdAt: "2026-07-05T10:00:00Z",
    updatedAt: "2026-07-15T17:00:00Z",
    leaseId: {
      _id: "lease-2",
      propertyUnitId: { _id: "u2", unitNumber: "4A" },
    },
    propertyId: {
      _id: "prop-2",
      pid: "prop-2",
      title: "Maple Ridge Condos",
      address: { street: "456 Maple Ave" },
    },
    inspectorId: {
      _id: "staff-1",
      firstName: "Sarah",
      lastName: "Miller",
      email: "sarah@example.com",
    },
    tenantId: {
      _id: "tenant-1",
      firstName: "John",
      lastName: "Smith",
      email: "john@example.com",
    },
  },
  {
    _id: "3",
    iuid: "ins-003",
    cuid: "client-1",
    type: InspectionType.ROUTINE,
    status: InspectionStatus.APPROVED,
    scheduledDate: "2026-07-01T09:00:00Z",
    completedDate: "2026-07-01T11:00:00Z",
    submittedAt: "2026-07-01T11:30:00Z",
    approvedAt: "2026-07-02T08:00:00Z",
    overallCondition: ConditionRating.EXCELLENT,
    rooms: [],
    media: [],
    createdBy: "staff-1",
    createdAt: "2026-06-20T10:00:00Z",
    updatedAt: "2026-07-02T08:00:00Z",
    leaseId: {
      _id: "lease-1",
      propertyUnitId: { _id: "u1", unitNumber: "2B" },
    },
    propertyId: {
      _id: "prop-1",
      pid: "prop-1",
      title: "Oakwood Apartments",
      address: { street: "123 Oak St" },
    },
    inspectorId: {
      _id: "staff-1",
      firstName: "James",
      lastName: "Carter",
      email: "james@example.com",
    },
    tenantId: {
      _id: "tenant-1",
      firstName: "John",
      lastName: "Smith",
      email: "john@example.com",
    },
  },
  {
    _id: "4",
    iuid: "ins-004",
    cuid: "client-1",
    type: InspectionType.MOVE_OUT,
    status: InspectionStatus.DISPUTED,
    scheduledDate: "2026-07-08T13:00:00Z",
    completedDate: "2026-07-08T15:00:00Z",
    submittedAt: "2026-07-08T15:30:00Z",
    disputeNotes: {
      text: "I disagree with the kitchen condition rating. The countertop damage was pre-existing.",
      html: "I disagree with the kitchen condition rating. The countertop damage was pre-existing.",
    },
    overallCondition: ConditionRating.FAIR,
    rooms: [],
    media: [],
    createdBy: "staff-1",
    createdAt: "2026-07-01T08:00:00Z",
    updatedAt: "2026-07-09T10:00:00Z",
    leaseId: {
      _id: "lease-2",
      propertyUnitId: { _id: "u2", unitNumber: "4A" },
    },
    propertyId: {
      _id: "prop-2",
      pid: "prop-2",
      title: "Maple Ridge Condos",
      address: { street: "456 Maple Ave" },
    },
    inspectorId: {
      _id: "staff-1",
      firstName: "James",
      lastName: "Carter",
      email: "james@example.com",
    },
    tenantId: {
      _id: "tenant-1",
      firstName: "John",
      lastName: "Smith",
      email: "john@example.com",
    },
  },
  {
    _id: "5",
    iuid: "ins-005",
    cuid: "client-1",
    type: InspectionType.MOVE_IN,
    status: InspectionStatus.APPROVED,
    scheduledDate: "2026-06-25T10:00:00Z",
    completedDate: "2026-06-25T12:00:00Z",
    submittedAt: "2026-06-25T12:30:00Z",
    approvedAt: "2026-06-26T09:00:00Z",
    tenantAcknowledgedAt: "2026-06-26T10:00:00Z",
    overallCondition: ConditionRating.GOOD,
    rooms: [],
    media: [],
    createdBy: "staff-1",
    createdAt: "2026-06-15T08:00:00Z",
    updatedAt: "2026-06-26T10:00:00Z",
    leaseId: {
      _id: "lease-1",
      propertyUnitId: { _id: "u1", unitNumber: "2B" },
    },
    propertyId: {
      _id: "prop-1",
      pid: "prop-1",
      title: "Oakwood Apartments",
      address: { street: "123 Oak St" },
    },
    inspectorId: {
      _id: "staff-1",
      firstName: "James",
      lastName: "Carter",
      email: "james@example.com",
    },
    tenantId: {
      _id: "tenant-1",
      firstName: "John",
      lastName: "Smith",
      email: "john@example.com",
    },
  },
];

export const useGetTenantInspections = (cuid: string) => {
  // TODO: Replace with inspectionService.listInspections(cuid)
  // Backend automatically scopes to tenant via auth middleware
  const fetchInspections = async (params: any) => {
    const searchTerm = params.searchTerm?.toLowerCase() || "";
    let filtered = [...MOCK_TENANT_INSPECTIONS];

    if (searchTerm) {
      filtered = filtered.filter((i) => {
        const property =
          typeof i.propertyId === "object" ? i.propertyId.title : "";

        return property.toLowerCase().includes(searchTerm);
      });
    }

    if (params.sortDirection) {
      filtered.sort((a, b) => {
        const dateA = new Date(a.scheduledDate).getTime();
        const dateB = new Date(b.scheduledDate).getTime();
        return params.sortDirection === "asc" ? dateA - dateB : dateB - dateA;
      });
    }

    return {
      items: filtered,
      pagination: {
        total: filtered.length,
        page: params.page || 1,
        limit: params.limit || 10,
      },
    };
  };

  const tableData = useTableData({
    queryKeys: ["tenant-inspections", cuid],
    fetchFn: fetchInspections,
    paginationConfig: {
      initialLimit: 10,
    },
  });

  const handleSearch = (search: string) => {
    tableData.handleFilterChange("searchTerm", search);
  };

  return {
    ...tableData,
    inspections: tableData.data?.items || [],
    totalCount: tableData.data?.pagination.total || 0,
    handleSearch,
  };
};

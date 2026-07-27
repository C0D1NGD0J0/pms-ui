import { useTableData } from "@components/Table/hook";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

const MOCK_INSPECTIONS: IInspection[] = [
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
    leaseId: { _id: "lease-1" },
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
    rooms: [],
    media: [],
    createdBy: "staff-2",
    createdAt: "2026-07-05T10:00:00Z",
    updatedAt: "2026-07-15T17:00:00Z",
    leaseId: { _id: "lease-1" },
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
      firstName: "Emily",
      lastName: "Davis",
      email: "emily@example.com",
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
    leaseId: { _id: "lease-1" },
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
      firstName: "Michael",
      lastName: "Brown",
      email: "michael@example.com",
    },
  },
  {
    _id: "4",
    iuid: "ins-004",
    cuid: "client-1",
    type: InspectionType.MOVE_IN,
    status: InspectionStatus.IN_PROGRESS,
    scheduledDate: "2026-07-14T10:00:00Z",
    rooms: [],
    media: [],
    createdBy: "staff-2",
    createdAt: "2026-07-12T09:00:00Z",
    updatedAt: "2026-07-14T10:30:00Z",
    leaseId: { _id: "lease-1" },
    propertyId: {
      _id: "prop-3",
      pid: "prop-3",
      title: "Pine Valley Homes",
      address: { street: "789 Pine Rd" },
    },
    inspectorId: {
      _id: "staff-1",
      firstName: "Sarah",
      lastName: "Miller",
      email: "sarah@example.com",
    },
    tenantId: {
      _id: "tenant-1",
      firstName: "Lisa",
      lastName: "Wilson",
      email: "lisa@example.com",
    },
  },
  {
    _id: "5",
    iuid: "ins-005",
    cuid: "client-1",
    type: InspectionType.MOVE_OUT,
    status: InspectionStatus.DISPUTED,
    scheduledDate: "2026-07-08T13:00:00Z",
    completedDate: "2026-07-08T15:00:00Z",
    submittedAt: "2026-07-08T15:30:00Z",
    disputeNotes: {
      text: "Tenant disputes kitchen condition rating.",
      html: "Tenant disputes kitchen condition rating.",
    },
    overallCondition: ConditionRating.FAIR,
    rooms: [],
    media: [],
    createdBy: "staff-1",
    createdAt: "2026-07-01T08:00:00Z",
    updatedAt: "2026-07-09T10:00:00Z",
    leaseId: { _id: "lease-1" },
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
      firstName: "Robert",
      lastName: "Taylor",
      email: "robert@example.com",
    },
  },
  {
    _id: "6",
    iuid: "ins-006",
    cuid: "client-1",
    type: InspectionType.ROUTINE,
    status: InspectionStatus.CANCELLED,
    scheduledDate: "2026-07-18T11:00:00Z",
    rooms: [],
    media: [],
    createdBy: "staff-2",
    createdAt: "2026-07-10T14:00:00Z",
    updatedAt: "2026-07-12T09:00:00Z",
    leaseId: { _id: "lease-1" },
    propertyId: {
      _id: "prop-3",
      pid: "prop-3",
      title: "Pine Valley Homes",
      address: { street: "789 Pine Rd" },
    },
    inspectorId: {
      _id: "staff-1",
      firstName: "Sarah",
      lastName: "Miller",
      email: "sarah@example.com",
    },
    tenantId: {
      _id: "tenant-1",
      firstName: "Amanda",
      lastName: "Johnson",
      email: "amanda@example.com",
    },
  },
  {
    _id: "7",
    iuid: "ins-007",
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
    leaseId: { _id: "lease-1" },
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
      firstName: "David",
      lastName: "Anderson",
      email: "david@example.com",
    },
  },
];

export const useGetInspections = (cuid: string) => {
  const fetchInspections = async (params: any) => {
    // TODO: Replace with inspectionService.listInspections(cuid, params)
    const searchTerm = params.searchTerm?.toLowerCase() || "";
    let filtered = [...MOCK_INSPECTIONS];

    if (params.type) {
      filtered = filtered.filter((i) => i.type === params.type);
    }

    if (searchTerm) {
      filtered = filtered.filter((i) => {
        const property =
          typeof i.propertyId === "object" ? i.propertyId.title : "";
        const tenant =
          typeof i.tenantId === "object"
            ? `${i.tenantId.firstName} ${i.tenantId.lastName}`
            : "";
        const inspector =
          typeof i.inspectorId === "object"
            ? `${i.inspectorId.firstName} ${i.inspectorId.lastName}`
            : "";

        return (
          property.toLowerCase().includes(searchTerm) ||
          tenant.toLowerCase().includes(searchTerm) ||
          inspector.toLowerCase().includes(searchTerm)
        );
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
    queryKeys: ["inspections", cuid],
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

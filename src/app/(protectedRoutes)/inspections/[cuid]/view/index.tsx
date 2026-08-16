import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { StatusBadge } from "@components/Badge/StatusBadge";
import {
  IInspectionListItem,
  InspectionStatus,
  InspectionType,
} from "@interfaces/inspection.interface";
import {
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUS_BADGE,
  INSPECTION_TYPE_LABELS,
  INSPECTION_TYPE_BADGE,
} from "@components/Inspection";

interface PropertyGroup {
  key: string;
  propertyName: string;
  inspections: IInspectionListItem[];
  counts: Partial<Record<InspectionStatus, number>>;
  total: number;
}
import {
  CustomDropdown,
  ToggleListItem,
  ModalContent,
  RichTextArea,
  ModalHeader,
  ModalFooter,
  DatePicker,
  FormField,
  FormLabel,
  Button,
  Modal,
} from "@components/FormElements";

interface InspectionListViewProps {
  cuid: string;
  inspections: IInspectionListItem[];
  totalCount: number;
  isLoading: boolean;
  pagination: {
    page: number;
    limit: number;
    order?: "asc" | "desc" | "";
  };
  searchQuery: string;
  typeFilter: string;
  typeFilterOptions: { label: string; value: string }[];
  isModalOpen: boolean;
  scheduleType: string;
  scheduleLease: string;
  scheduleDate: string;
  scheduleInspector: string;
  scheduleNotes: string;
  refundDeposit: boolean;
  selectedLeaseInfo?: {
    property: string;
    unit: string;
    tenant: string;
    depositAmount?: number;
  };
  leaseOptions: { value: string; label: string }[];
  inspectorOptions: { value: string; label: string }[];
  availableTypeOptions: { value: string; label: string }[];
  propertyOptions: { value: string; label: string }[];
  unitOptions: { value: string; label: string }[];
  showUnitField: boolean;
  maxDate: string | null;
  schedulePropertyId: string;
  schedulePropertyUnitId: string;
  sortDirection: "" | "asc" | "desc";
  handleSearch: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handlePageChange: (page: number, pageSize?: number) => void;
  handleTypeFilter: (value: string) => void;
  handleSortDirectionChange: () => void;
  handleRowClick: (record: IInspectionListItem) => void;
  handleOpenModal: () => void;
  handleCloseModal: () => void;
  handleSchedule: () => void;
  setScheduleType: (value: string) => void;
  setScheduleLease: (value: string) => void;
  setScheduleDate: (value: string) => void;
  setScheduleInspector: (value: string) => void;
  setScheduleNotes: (value: string) => void;
  setRefundDeposit: (value: boolean) => void;
  setSchedulePropertyId: (value: string) => void;
  setSchedulePropertyUnitId: (value: string) => void;
  isSubscriptionActive: boolean;
}

export function InspectionListView({
  cuid,
  inspections,
  totalCount,
  isLoading,
  pagination,
  searchQuery,
  typeFilter,
  typeFilterOptions,
  isModalOpen,
  scheduleType,
  scheduleLease,
  scheduleDate,
  scheduleInspector,
  scheduleNotes,
  refundDeposit,
  selectedLeaseInfo,
  leaseOptions,
  inspectorOptions,
  availableTypeOptions,
  propertyOptions,
  unitOptions,
  showUnitField,
  maxDate,
  schedulePropertyId,
  schedulePropertyUnitId,
  sortDirection,
  handleSearch,
  handlePageChange,
  handleTypeFilter,
  handleSortDirectionChange,
  handleRowClick,
  handleOpenModal,
  handleCloseModal,
  handleSchedule,
  setScheduleType,
  setScheduleLease,
  setScheduleDate,
  setScheduleInspector,
  setScheduleNotes,
  setRefundDeposit,
  setSchedulePropertyId,
  setSchedulePropertyUnitId,
  isSubscriptionActive,
}: InspectionListViewProps) {
  const grouped = useMemo<PropertyGroup[]>(() => {
    const map = new Map<string, PropertyGroup>();
    for (const item of inspections) {
      const key = item.propertyName || "Unknown Property";
      if (!map.has(key)) {
        map.set(key, {
          key,
          propertyName: key,
          inspections: [],
          counts: {},
          total: 0,
        });
      }
      const group = map.get(key)!;
      group.inspections.push(item);
      group.counts[item.status] = (group.counts[item.status] ?? 0) + 1;
      group.total++;
    }
    return Array.from(map.values());
  }, [inspections]);

  const groupColumns = useMemo<TableColumn<PropertyGroup>[]>(
    () => [
      {
        title: "Property",
        dataIndex: "propertyName",
        render: (value: string) => (
          <span className="sr-property-group-name">{value}</span>
        ),
      },
      {
        title: "Inspections",
        dataIndex: "total",
        width: 120,
        render: (value: number) => (
          <span className="sr-group-count">
            {value} {value === 1 ? "inspection" : "inspections"}
          </span>
        ),
      },
      {
        title: "Status Summary",
        dataIndex: "counts",
        render: (counts: Partial<Record<InspectionStatus, number>>) => (
          <div className="sr-group-status-pills">
            {(Object.entries(counts) as [InspectionStatus, number][]).map(
              ([status, count]) => (
                <StatusBadge
                  key={status}
                  status={INSPECTION_STATUS_BADGE[status] ?? "inactive"}
                >
                  {count} {INSPECTION_STATUS_LABELS[status] ?? status}
                </StatusBadge>
              )
            )}
          </div>
        ),
      },
    ],
    []
  );

  const columns = useMemo<TableColumn<IInspectionListItem>[]>(
    () => [
      {
        title: "Type",
        dataIndex: "type",
        render: (value: InspectionType) => (
          <StatusBadge status={INSPECTION_TYPE_BADGE[value]}>
            {INSPECTION_TYPE_LABELS[value]}
          </StatusBadge>
        ),
      },
      {
        title: "Tenant",
        dataIndex: "tenantName",
        render: (value: string | null) => value || "—",
      },
      {
        title: "Scheduled",
        dataIndex: "scheduledDate",
        render: (value: string) =>
          formatDate(value, { displayFormat: "shortMonth" }),
      },
      {
        title: "Status",
        dataIndex: "status",
        render: (value: string) => {
          const status =
            INSPECTION_STATUS_BADGE[
              value as keyof typeof INSPECTION_STATUS_BADGE
            ] || "inactive";
          const label =
            INSPECTION_STATUS_LABELS[
              value as keyof typeof INSPECTION_STATUS_LABELS
            ] || value;
          return <StatusBadge status={status}>{label}</StatusBadge>;
        },
      },
      {
        title: "Inspector",
        dataIndex: "inspectorName",
        render: (value: string | null) => value || "—",
      },
      {
        title: "Action",
        dataIndex: "iuid",
        width: 80,
        render: (_: string, record: IInspectionListItem) => {
          const isEditable =
            record.status === "scheduled" ||
            record.status === "in_progress" ||
            record.status === "disputed";
          return (
            <div className="action-icons" onClick={(e) => e.stopPropagation()}>
              <a
                href={`/inspections/${cuid}/${record.iuid}`}
                className="action-icon view-icon"
                title="View inspection"
              >
                <Icon name="bx-show" />
              </a>
              {isEditable && (
                <a
                  href={`/inspections/${cuid}/${record.iuid}/edit`}
                  className="action-icon edit-icon"
                  title="Edit inspection"
                >
                  <Icon name="bx-edit-alt" />
                </a>
              )}
            </div>
          );
        },
      },
    ],
    [cuid]
  );

  // Sub-table columns — same as above minus the Property column
  const subColumns = useMemo(
    () => columns.filter((c) => c.dataIndex !== "propertyName"),
    [columns]
  );

  const headerButton = (
    <Button
      label="Schedule New"
      className="btn btn-primary"
      onClick={handleOpenModal}
      icon={<Icon name="bx-plus" />}
      disabled={!isSubscriptionActive}
    />
  );

  const emptyState = (
    <EmptyState
      icon={{ name: "bx-search-alt", variant: "boxicon" }}
      title="No Inspections"
      description="Schedule your first inspection to track property conditions."
      action={
        <Button
          label="Schedule New"
          className="btn btn-primary btn-sm"
          onClick={handleOpenModal}
          icon={<Icon name="bx-plus" />}
        />
      }
    />
  );

  return (
    <div className="page-container">
      <div className="page inspections">
        <PageHeader
          title="Inspections"
          headerBtn={headerButton}
          breadcrumbItems={[
            { title: "Dashboard", href: "/dashboard" },
            { title: "Inspections" },
          ]}
        />

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table<PropertyGroup>
                columns={groupColumns}
                dataSource={grouped}
                loading={isLoading}
                rowKey="key"
                tableVariant="alt-2"
                withHeader
                searchOpts={{
                  isVisible: true,
                  value: searchQuery,
                  placeholder: "Search inspections...",
                  onChange: handleSearch,
                }}
                filterOpts={{
                  isVisible: true,
                  value: typeFilter,
                  options: typeFilterOptions,
                  onFilterChange: handleTypeFilter,
                  sortDirection,
                  onSortDirectionChange: handleSortDirectionChange,
                }}
                emptyText={emptyState}
                pagination={{
                  current: pagination?.page || 1,
                  pageSize: pagination?.limit || 10,
                  total: totalCount,
                  onChange: handlePageChange,
                }}
                expandable={{
                  expandedRowRender: (group) => (
                    <Table<IInspectionListItem>
                      columns={subColumns}
                      dataSource={group.inspections}
                      rowKey="iuid"
                      tableVariant="alt-2"
                      pagination={false}
                      antTableProps={{
                        onRow: (record) => ({
                          onClick: () => handleRowClick(record),
                          style: { cursor: "pointer" },
                        }),
                      }}
                    />
                  ),
                  defaultExpandAllRows: grouped.length === 1,
                  rowExpandable: (group) => group.inspections.length > 0,
                }}
              />
            </Panel>
          </PanelsWrapper>
        </div>

        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          size="medium"
          destroyOnHidden
        >
          <ModalHeader title="Schedule Inspection" onClose={handleCloseModal} />
          <ModalContent>
            {/* Section 1: Inspection Details */}
            <div className="inspection-form-section">
              <h4 className="inspection-form-section__title">
                <Icon name="bx-clipboard" /> Inspection Details
              </h4>

              <FormField>
                <FormLabel
                  htmlFor="schedule-lease"
                  label="Lease"
                  required={scheduleType !== InspectionType.ROUTINE}
                />
                <CustomDropdown
                  id="schedule-lease"
                  options={leaseOptions}
                  value={scheduleLease}
                  onChange={setScheduleLease}
                  placeholder={
                    scheduleType === InspectionType.ROUTINE
                      ? "Select lease (optional)"
                      : "Select lease..."
                  }
                  required={scheduleType !== InspectionType.ROUTINE}
                />
              </FormField>

              <FormField>
                <FormLabel
                  htmlFor="schedule-type"
                  label="Inspection Type"
                  required
                />
                <CustomDropdown
                  id="schedule-type"
                  options={availableTypeOptions}
                  value={scheduleType}
                  onChange={setScheduleType}
                  placeholder="Select type..."
                  required
                />
              </FormField>

              {scheduleType === InspectionType.ROUTINE && !scheduleLease && (
                <div className="inspection-form-row">
                  <FormField>
                    <FormLabel
                      htmlFor="schedule-property"
                      label="Property"
                      required
                    />
                    <CustomDropdown
                      id="schedule-property"
                      options={propertyOptions}
                      value={schedulePropertyId}
                      onChange={(val) => {
                        setSchedulePropertyId(val);
                        setSchedulePropertyUnitId("");
                      }}
                      placeholder="Select property..."
                      required
                    />
                  </FormField>
                  {showUnitField && (
                    <FormField>
                      <FormLabel htmlFor="schedule-unit" label="Unit" />
                      <CustomDropdown
                        id="schedule-unit"
                        options={unitOptions}
                        value={schedulePropertyUnitId}
                        onChange={setSchedulePropertyUnitId}
                        placeholder="Select unit..."
                      />
                    </FormField>
                  )}
                </div>
              )}
            </div>

            {/* Section 2: Scheduling */}
            <div className="inspection-form-section">
              <h4 className="inspection-form-section__title">
                <Icon name="bx-calendar" /> Scheduling
              </h4>

              <div className="inspection-form-row">
                <FormField>
                  <FormLabel
                    htmlFor="schedule-date"
                    label="Scheduled Date"
                    required
                  />
                  <DatePicker
                    id="schedule-date"
                    name="scheduledDate"
                    value={scheduleDate}
                    onChange={setScheduleDate}
                    placeholder="Select date..."
                    disablePastDates
                    maxDate={maxDate}
                  />
                </FormField>

                <FormField>
                  <FormLabel htmlFor="schedule-inspector" label="Inspector" />
                  <CustomDropdown
                    id="schedule-inspector"
                    options={inspectorOptions}
                    value={scheduleInspector}
                    onChange={setScheduleInspector}
                    placeholder="Select inspector..."
                  />
                </FormField>
              </div>
            </div>

            {/* Section 3: Deposit Refund (move-out only) */}
            {scheduleType === InspectionType.MOVE_OUT && (
              <div className="inspection-form-section">
                <ToggleListItem
                  title="Refund security deposit on approval"
                  description={
                    selectedLeaseInfo?.depositAmount
                      ? `Deposit amount: $${selectedLeaseInfo.depositAmount.toLocaleString()}`
                      : "Select a lease to see deposit amount"
                  }
                  icon="bx-wallet"
                  name="refundDeposit"
                  initialState={refundDeposit}
                  onChange={(val) => setRefundDeposit(val)}
                />
              </div>
            )}

            {/* Section 4: Notes */}
            <div className="inspection-form-section">
              <h4 className="inspection-form-section__title">
                <Icon name="bx-note" /> Notes
              </h4>
              <RichTextArea
                id="schedule-notes"
                name="scheduleNotes"
                value={scheduleNotes}
                onChange={(e) => setScheduleNotes(e.target.value)}
                placeholder="Add any notes about this inspection..."
                rows={3}
              />
            </div>
          </ModalContent>
          <ModalFooter>
            <Button
              label="Cancel"
              className="btn btn-secondary"
              onClick={handleCloseModal}
            />
            <Button
              label="Schedule"
              className="btn btn-primary"
              onClick={handleSchedule}
            />
          </ModalFooter>
        </Modal>
      </div>
    </div>
  );
}

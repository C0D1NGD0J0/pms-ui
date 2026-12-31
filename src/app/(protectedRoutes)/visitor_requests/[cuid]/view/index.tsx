import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { FormSection } from "@components/FormLayout";
import { useEntitlements } from "@src/hooks/contexts";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import type { UseFormReturnType } from "@mantine/form";
import { GP_STATUS_BADGE_MAP } from "@utils/statusMaps";
import { PanelsWrapper, Panel } from "@components/Panel";
import { RevokeGuestPassModal } from "@components/GuestPass";
import { GuestPassStatus } from "@interfaces/guestPass.interface";
import { TabContainer } from "@components/Tab/components/TabContainer";
import type {
  IGuestPassStats,
  IGuestPass,
} from "@interfaces/guestPass.interface";
import type { CreateGuestPassAdminFormValues } from "@validations/guestPass.validations";
import {
  PURPOSE_OPTIONS,
  EXPIRY_OPTIONS,
} from "@validations/guestPass.validations";
import {
  getGuestPassCreatorName,
  getGuestPassHostName,
} from "@utils/guestPassHelpers";
import {
  ModalContent,
  ModalFooter,
  ModalHeader,
} from "@components/FormElements/Modal";
import {
  FormField,
  FormLabel,
  FormInput,
  TextArea,
  Select,
  Button,
  Modal,
  Form,
} from "@components/FormElements";

// ── Helpers ───────────────────────────────────────────────────────────────────

function getTimeRemaining(validUntil: string): {
  text: string;
  isActive: boolean;
} {
  const diff = new Date(validUntil).getTime() - Date.now();
  if (diff <= 0) return { text: "", isActive: false };

  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return { text: `${mins} min`, isActive: true };

  const hrs = Math.floor(mins / 60);
  const remainMins = mins % 60;
  return {
    text: remainMins > 0 ? `${hrs} hr ${remainMins} min` : `${hrs} hr`,
    isActive: true,
  };
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface VisitorRequestsViewProps {
  cuid: string;
  isSecurityStaff: boolean;
  isAdminOrManager: boolean;
  stats: IGuestPassStats;
  allPasses: IGuestPass[];
  expectedVisitors: IGuestPass[];
  passesByProperty: Record<
    string,
    { name: string; passes: IGuestPass[]; activeCount: number }
  >;
  isLoading: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  statusFilter: string;
  propertyFilter: string;
  hasActiveFilters: boolean;
  statusOptions: { value: string; label: string }[];
  propertyOptions: { value: string; label: string }[];
  checkInPropertyOptions: { value: string; label: string }[];
  unitOptions: { value: string; label: string }[];
  isCreateModalOpen: boolean;
  isSuccessModalOpen: boolean;
  createdPass: IGuestPass | null;
  isSubmitting: boolean;
  form: UseFormReturnType<CreateGuestPassAdminFormValues>;
  selectedPass: IGuestPass | null;
  isDetailOpen: boolean;
  codeDigits: string[];
  validationPropertyId: string;
  validationResult: {
    valid: boolean;
    pass?: IGuestPass;
    reason?: string;
  } | null;
  entryNotes: string;
  isValidating: boolean;
  acknowledgedIds: Set<string>;
  selectedIds: string[];
  collapsedGroups: Set<string>;
  handleStatusFilter: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handlePropertyFilter: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleSearch: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleClearFilters: () => void;
  handleOpenCreateModal: () => void;
  handleCloseCreateModal: () => void;
  handleSubmitPass: (e: React.FormEvent) => void;
  handleCloseSuccessModal: () => void;
  handleRevoke: (pass: IGuestPass) => void;
  revokeTarget: IGuestPass | null;
  isRevoking: boolean;
  handleCloseRevoke: () => void;
  handleConfirmRevoke: (reason?: string) => void;
  handleViewDetail: (pass: IGuestPass) => void;
  handleCloseDetail: () => void;
  handleCodeDigitChange: (index: number, value: string) => void;
  handleCodeKeyDown: (index: number, e: React.KeyboardEvent) => void;
  handleValidateCode: () => void;
  handleConfirmEntry: () => void;
  handleDismissValidation: () => void;
  setValidationPropertyId: (id: string) => void;
  setEntryNotes: (notes: string) => void;
  handleAcknowledge: (vpuid: string) => void;
  handleBulkAcknowledge: () => void;
  handleToggleSelect: (vpuid: string) => void;
  handleToggleGroup: (propertyId: string) => void;
}

// ── Main View ─────────────────────────────────────────────────────────────────

export function VisitorRequestsView(props: VisitorRequestsViewProps) {
  const t = useTranslations("guestPass");

  if (props.isSecurityStaff) {
    return <SecurityView {...props} t={t} />;
  }

  return <AdminView {...props} t={t} />;
}

// ══════════════════════════════════════════════════════════════════════════════
// Security / Staff View
// ══════════════════════════════════════════════════════════════════════════════

function SecurityView(
  props: VisitorRequestsViewProps & { t: ReturnType<typeof useTranslations> }
) {
  const { t, stats, expectedVisitors, acknowledgedIds, selectedIds } = props;

  const unacknowledgedCount = expectedVisitors.filter(
    (p) => !p.isAcknowledged && !acknowledgedIds.has(p.vpuid)
  ).length;

  const columns: TableColumn<IGuestPass>[] = useMemo(
    () => [
      {
        title: t("table.visitor"),
        dataIndex: "visitorInfo",
        render: (_: unknown, record: IGuestPass) => (
          <span>
            <strong>{record.visitorInfo.name}</strong>
            {record.purpose && (
              <>
                <br />
                <span className="gp-time-past">{record.purpose}</span>
              </>
            )}
          </span>
        ),
      },
      {
        title: t("table.hostUnit"),
        dataIndex: "createdBy",
        render: (_: unknown, record: IGuestPass) => {
          const unit = record.propertyUnitId;
          return (
            <span>
              {getGuestPassHostName(record) || "—"}
              {unit && (
                <>
                  <br />
                  <span className="gp-time-past">Unit {unit.unitNumber}</span>
                </>
              )}
            </span>
          );
        },
      },
      {
        title: t("table.property"),
        dataIndex: "propertyId",
        render: (_: unknown, record: IGuestPass) =>
          record.propertyId?.name || "—",
      },
      {
        title: t("table.arriving"),
        dataIndex: "validUntil",
        render: (_: unknown, record: IGuestPass) => {
          if (record.status === GuestPassStatus.USED && record.usedAt) {
            return (
              <span className="gp-time-past">
                Used {formatDate(record.usedAt, { displayFormat: "numeric" })}
              </span>
            );
          }
          const time = getTimeRemaining(record.validUntil);
          if (time.isActive) {
            return <span className="gp-time-remaining">{time.text}</span>;
          }
          return <span className="gp-time-past">Expired</span>;
        },
      },
      {
        title: t("table.status"),
        dataIndex: "status",
        render: (value: GuestPassStatus) => {
          const badge = GP_STATUS_BADGE_MAP[value];
          return <StatusBadge status={badge.status}>{badge.label}</StatusBadge>;
        },
      },
      {
        title: t("table.ack"),
        dataIndex: "vpuid",
        width: 50,
        render: (_: unknown, record: IGuestPass) => {
          const isAcked =
            record.isAcknowledged || acknowledgedIds.has(record.vpuid);
          if (isAcked) {
            return (
              <span className="gp-ack gp-ack--done" title="Acknowledged">
                &#10003;
              </span>
            );
          }
          return (
            <span
              className="gp-ack gp-ack--pending"
              title="Click to acknowledge"
              onClick={() => props.handleAcknowledge(record.vpuid)}
            >
              &#9675;
            </span>
          );
        },
      },
    ],
    [t, acknowledgedIds, props]
  );

  return (
    <div className="page visitor-requests-security">
      <PageHeader
        title={t("securityTitle")}
        subtitle={t("securitySubtitle")}
        headerBtn={
          <div className="gp-live">
            <span className="gp-live__dot" />
            {t("liveShort")}
          </div>
        }
      />

      <div className="page-content">
        {/* ── Stats ─────────────────────────────────────────────────── */}
        <CardGrid>
          <Card
            label={t("cards.expectedToday")}
            value={stats.active + stats.pending}
            icon={<Icon name="bx-calendar-check" />}
            color="success"
          />
          <Card
            label={t("cards.arrivingNextHour")}
            value={3}
            icon={<Icon name="bx-time-five" />}
            color="warning"
          />
          <Card
            label={t("cards.unacknowledged")}
            value={unacknowledgedCount}
            icon={<Icon name="bx-bell" />}
            color="danger"
          />
        </CardGrid>

        {/* ── Code Validation Panel ─────────────────────────────────── */}
        <CodeValidationPanel {...props} t={t} />

        {/* ── Expected Visitors Table ───────────────────────────────── */}
        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table<IGuestPass>
              columns={columns}
              dataSource={expectedVisitors}
              loading={props.isLoading}
              rowKey="vpuid"
              withHeader
              headerTitle={t("tabs.expectedToday")}
              customFilters={
                selectedIds.length > 0 ? (
                  <Button
                    label={`${t("bulkAcknowledge")} (${selectedIds.length})`}
                    className="btn btn-primary btn-sm"
                    onClick={props.handleBulkAcknowledge}
                  />
                ) : undefined
              }
              emptyText={
                <EmptyState
                  icon={{ name: "bx-calendar-check", variant: "boxicon" }}
                  title={t("empty.noExpected")}
                  description="No visitors are expected today."
                />
              }
              pagination={{
                pageSize: 10,
                showSizeChanger: false,
              }}
            />
          </Panel>
        </PanelsWrapper>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// Admin / Manager View
// ══════════════════════════════════════════════════════════════════════════════

function AdminView(
  props: VisitorRequestsViewProps & { t: ReturnType<typeof useTranslations> }
) {
  const {
    t,
    stats,
    expectedVisitors,
    passesByProperty,
    statusFilter,
    propertyFilter,
    hasActiveFilters,
    statusOptions,
    propertyOptions,
    collapsedGroups,
  } = props;

  // ── All Passes columns ────────────────────────────────────────────────────
  const allPassesColumns: TableColumn<IGuestPass>[] = useMemo(
    () => [
      {
        title: t("table.visitor"),
        dataIndex: "visitorInfo",
        render: (_: unknown, record: IGuestPass) => (
          <span>
            <strong>{record.visitorInfo.name}</strong>
            {record.purpose && (
              <>
                <br />
                <span className="gp-time-past">{record.purpose}</span>
              </>
            )}
          </span>
        ),
      },
      {
        title: t("table.hostUnit"),
        dataIndex: "createdBy",
        render: (_: unknown, record: IGuestPass) => {
          const unit = record.propertyUnitId;
          return (
            <span>
              {getGuestPassHostName(record) || "—"}
              {unit && (
                <>
                  <br />
                  <span className="gp-time-past">Unit {unit.unitNumber}</span>
                </>
              )}
            </span>
          );
        },
      },
      {
        title: t("table.code"),
        dataIndex: "code",
        render: (value: string, record: IGuestPass) =>
          record.status === GuestPassStatus.ACTIVE ||
          record.status === GuestPassStatus.PENDING ? (
            <span className="gp-code">{value}</span>
          ) : (
            <span className="gp-time-past">—</span>
          ),
      },
      {
        title: t("table.createdBy"),
        key: "createdByName",
        dataIndex: "createdBy",
        render: (_: unknown, record: IGuestPass) =>
          getGuestPassCreatorName(record) || "—",
      },
      {
        title: t("table.validUntil"),
        dataIndex: "validUntil",
        render: (value: string, record: IGuestPass) => {
          if (
            record.status === GuestPassStatus.ACTIVE ||
            record.status === GuestPassStatus.PENDING
          ) {
            const time = getTimeRemaining(value);
            if (time.isActive) {
              return (
                <span className="gp-time-remaining">{time.text} left</span>
              );
            }
          }
          return (
            <span className="gp-time-past">
              {formatDate(value, { displayFormat: "numeric" })}
            </span>
          );
        },
      },
      {
        title: t("table.status"),
        dataIndex: "status",
        render: (value: GuestPassStatus) => {
          const badge = GP_STATUS_BADGE_MAP[value];
          return <StatusBadge status={badge.status}>{badge.label}</StatusBadge>;
        },
      },
      {
        title: t("table.actions"),
        dataIndex: "vpuid",
        width: 80,
        render: (_: unknown, record: IGuestPass) => (
          <div className="action-icons">
            <span
              className="action-icon view-icon"
              title="View details"
              onClick={() => props.handleViewDetail(record)}
            >
              <Icon name="bx-show" />
            </span>
            {(record.status === GuestPassStatus.ACTIVE ||
              record.status === GuestPassStatus.PENDING) && (
              <Button
                variant="plain"
                className="gp-clear-btn"
                title={t("revokePass")}
                onClick={() => props.handleRevoke(record)}
                type="button"
              >
                <Icon name="bx-x" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [t, props]
  );

  // ── Expected visitors columns (same as security minus ack) ────────────────
  const expectedColumns: TableColumn<IGuestPass>[] = useMemo(
    () => [
      {
        title: t("table.visitor"),
        dataIndex: "visitorInfo",
        render: (_: unknown, record: IGuestPass) => (
          <span>
            <strong>{record.visitorInfo.name}</strong>
            {record.purpose && (
              <>
                <br />
                <span className="gp-time-past">{record.purpose}</span>
              </>
            )}
          </span>
        ),
      },
      {
        title: t("table.hostUnit"),
        dataIndex: "createdBy",
        render: (_: unknown, record: IGuestPass) => {
          const unit = record.propertyUnitId;
          return (
            <span>
              {getGuestPassHostName(record) || "—"}
              {unit && (
                <>
                  <br />
                  <span className="gp-time-past">Unit {unit.unitNumber}</span>
                </>
              )}
            </span>
          );
        },
      },
      {
        title: t("table.property"),
        dataIndex: "propertyId",
        render: (_: unknown, record: IGuestPass) =>
          record.propertyId?.name || "—",
      },
      {
        title: t("table.code"),
        dataIndex: "code",
        render: (value: string) => <span className="gp-code">{value}</span>,
      },
      {
        title: t("table.arriving"),
        dataIndex: "validUntil",
        render: (_: unknown, record: IGuestPass) => {
          const time = getTimeRemaining(record.validUntil);
          return time.isActive ? (
            <span className="gp-time-remaining">{time.text}</span>
          ) : (
            <span className="gp-time-past">Expired</span>
          );
        },
      },
      {
        title: t("table.status"),
        dataIndex: "status",
        render: (value: GuestPassStatus) => {
          const badge = GP_STATUS_BADGE_MAP[value];
          return <StatusBadge status={badge.status}>{badge.label}</StatusBadge>;
        },
      },
    ],
    [t]
  );

  // ── Filters ───────────────────────────────────────────────────────────────
  const filters = (
    <>
      <div className="search-bar">
        <FormInput
          name="search"
          placeholder={t("filters.searchVisitor")}
          className="search-input"
          onChange={props.handleSearch}
        />
        <Button variant="plain" className="search-btn" type="button">
          <Icon name="bx-search" />
        </Button>
      </div>
      <Select
        id="property-filter"
        name="propertyFilter"
        placeholder={t("filters.allProperties")}
        options={propertyOptions}
        value={propertyFilter}
        onChange={props.handlePropertyFilter}
      />
      <Select
        id="status-filter"
        name="statusFilter"
        placeholder={t("filters.allStatus")}
        options={statusOptions}
        value={statusFilter}
        onChange={props.handleStatusFilter}
      />
      {hasActiveFilters && (
        <Button
          variant="plain"
          className="gp-clear-btn"
          onClick={props.handleClearFilters}
          type="button"
          title={t("filters.clear")}
        >
          <Icon name="bx-x" />
        </Button>
      )}
    </>
  );

  // ── Tab items ─────────────────────────────────────────────────────────────
  const tabItems = [
    {
      id: "validateCode",
      label: t("tabs.validateCode"),
      content: <CodeValidationPanel {...props} t={t} />,
    },
    {
      id: "allPasses",
      label: t("tabs.allPasses"),
      content: (
        <>
          {Object.entries(passesByProperty).map(
            ([propId, { name, passes, activeCount }]) => (
              <div key={propId} className="gp-property-group">
                <div
                  className="gp-property-group__header"
                  onClick={() => props.handleToggleGroup(propId)}
                >
                  <span
                    className={`gp-property-group__arrow ${
                      !collapsedGroups.has(propId)
                        ? "gp-property-group__arrow--open"
                        : ""
                    }`}
                  >
                    &#9654;
                  </span>
                  <span className="gp-property-group__name">{name}</span>
                  {activeCount > 0 && (
                    <span className="gp-property-group__active-badge">
                      {activeCount} active
                    </span>
                  )}
                  <span className="gp-property-group__count">
                    &middot; {passes.length} total
                  </span>
                </div>
                {!collapsedGroups.has(propId) && (
                  <div className="gp-property-group__body">
                    <Table<IGuestPass>
                      columns={allPassesColumns}
                      dataSource={passes}
                      rowKey="vpuid"
                      emptyText={
                        <EmptyState
                          icon={{ name: "bx-group", variant: "boxicon" }}
                          title={t("empty.noActive")}
                          description="Active visitor requests will appear here."
                        />
                      }
                    />
                  </div>
                )}
              </div>
            )
          )}
          {Object.keys(passesByProperty).length === 0 && (
            <EmptyState
              icon={{ name: "bx-id-card", variant: "boxicon" }}
              title={t("empty.noPasses")}
              description="Passes created by tenants will appear here."
            />
          )}
        </>
      ),
    },
    {
      id: "expectedToday",
      label: `${t("tabs.expectedToday")} (${expectedVisitors.length})`,
      content: (
        <Table<IGuestPass>
          columns={expectedColumns}
          dataSource={expectedVisitors}
          loading={props.isLoading}
          rowKey="vpuid"
          emptyText={
            <EmptyState
              icon={{ name: "bx-calendar-check", variant: "boxicon" }}
              title={t("empty.noExpected")}
              description="No visitors are expected today."
            />
          }
          pagination={{ pageSize: 10, showSizeChanger: false }}
        />
      ),
    },
  ];

  return (
    <div className="page visitor-requests-admin">
      <PageHeader
        title={t("title")}
        headerBtn={
          // Only admins/managers may issue passes (staff are view-only)
          props.isAdminOrManager ? (
            <Button
              label={t("createPassAdmin")}
              className="btn btn-outline"
              onClick={props.handleOpenCreateModal}
              icon={<Icon name="bx-user-plus" />}
            />
          ) : undefined
        }
      />

      <div className="page-content">
        {/* ── Stats (5 cards, clickable to filter) ──────────────────── */}
        <CardGrid cols={4}>
          <Card
            label={t("cards.active")}
            value={stats.active}
            icon={<Icon name="bx-check-circle" />}
            color="success"
            onClick={() =>
              props.handleStatusFilter({
                target: { value: GuestPassStatus.ACTIVE },
              } as React.ChangeEvent<HTMLSelectElement>)
            }
          />
          <Card
            label={t("cards.pending")}
            value={stats.pending}
            icon={<Icon name="bx-loader" />}
            color="info"
          />
          <Card
            label={t("cards.used")}
            value={stats.used}
            icon={<Icon name="bx-user-check" />}
            color="primary"
          />
          <Card
            label={t("cards.expired")}
            value={stats.expired}
            icon={<Icon name="bx-time-five" />}
            color="warning"
          />
        </CardGrid>

        {/* ── Tabs ──────────────────────────────────────────────────── */}
        <PanelsWrapper>
          <Panel variant="alt-2">
            <div className="panel-header">
              <div className="panel-header__title">
                <h4>{t("title")}</h4>
              </div>
              <div className="panel-header__menu">{filters}</div>
            </div>
            <TabContainer tabItems={tabItems} defaultTab="validateCode" />
          </Panel>
        </PanelsWrapper>
      </div>

      {/* ── Create Modal ─────────────────────────────────────────────── */}
      <CreatePassModal {...props} t={t} />

      {/* ── Success Modal ────────────────────────────────────────────── */}
      <SuccessModal {...props} t={t} />

      {/* ── Detail Drawer ────────────────────────────────────────────── */}
      <DetailDrawer {...props} t={t} />

      {/* ── Revoke Confirm ───────────────────────────────────────────── */}
      <RevokeGuestPassModal
        isOpen={!!props.revokeTarget}
        visitorName={props.revokeTarget?.visitorInfo?.name}
        isRevoking={props.isRevoking}
        onClose={props.handleCloseRevoke}
        onConfirm={props.handleConfirmRevoke}
      />
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// Code Validation Panel (shared between security and admin)
// ══════════════════════════════════════════════════════════════════════════════

function CodeValidationPanel(
  props: VisitorRequestsViewProps & { t: ReturnType<typeof useTranslations> }
) {
  const {
    t,
    codeDigits,
    validationResult,
    entryNotes,
    isValidating,
    checkInPropertyOptions,
  } = props;

  const codeComplete = codeDigits.every((d) => d !== "");

  return (
    <div className="gp-validate">
      <div className="gp-validate__title">
        <Icon name="bx-lock-alt" /> {t("validateCode")}
      </div>

      <div className="gp-validate__inputs">
        <div className="gp-otp">
          {codeDigits.map((digit, i) => (
            <input
              key={i}
              id={`otp-${i}`}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              className={`gp-otp__digit ${digit ? "gp-otp__digit--filled" : ""}`}
              onChange={(e) => props.handleCodeDigitChange(i, e.target.value)}
              onKeyDown={(e) => props.handleCodeKeyDown(i, e)}
            />
          ))}
        </div>

        <Select
          id="validation-property"
          name="validationProperty"
          placeholder={t("filters.allProperties")}
          options={checkInPropertyOptions}
          value={props.validationPropertyId}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            props.setValidationPropertyId(e.target.value)
          }
        />

        <Button
          label={isValidating ? "Validating..." : t("validateCode")}
          className="btn btn-primary"
          onClick={props.handleValidateCode}
          disabled={!codeComplete || isValidating}
          loading={isValidating}
        />
      </div>

      {/* Valid result */}
      {validationResult?.valid && validationResult.pass && (
        <div className="gp-result gp-result--valid">
          <div className="gp-result__header gp-result__header--valid">
            <Icon name="bx-check-circle" /> {t("validation.valid")}
          </div>
          <div className="gp-result__grid">
            <div className="gp-result__item">
              <div className="label">{t("table.visitor")}</div>
              <div className="value">
                {validationResult.pass.visitorInfo.name}
              </div>
            </div>
            <div className="gp-result__item">
              <div className="label">{t("form.purpose")}</div>
              <div className="value">
                {validationResult.pass.purpose || "—"}
              </div>
            </div>
            {validationResult.pass.hostNotes && (
              <div className="gp-result__item">
                <div className="label">{t("form.hostNotes")}</div>
                <div className="value">{validationResult.pass.hostNotes}</div>
              </div>
            )}
            <div className="gp-result__item">
              <div className="label">Host</div>
              <div className="value">
                {getGuestPassHostName(validationResult.pass) || "—"}
                {validationResult.pass.propertyUnitId &&
                  ` (Unit ${validationResult.pass.propertyUnitId.unitNumber})`}
              </div>
            </div>
            <div className="gp-result__item">
              <div className="label">Expires</div>
              <div className="value gp-time-remaining">
                {getTimeRemaining(validationResult.pass.validUntil).text ||
                  "Expired"}
              </div>
            </div>
          </div>
          <div className="gp-result__actions">
            <FormInput
              name="entryNotes"
              className="gp-result__notes"
              placeholder={t("form.entryNotes")}
              value={entryNotes}
              onChange={(e) => props.setEntryNotes(e.target.value)}
            />
            <Button
              label={t("confirmEntry")}
              className="btn btn-primary"
              onClick={props.handleConfirmEntry}
            />
            <Button
              label={t("dismiss")}
              className="btn btn-default"
              onClick={props.handleDismissValidation}
            />
          </div>
        </div>
      )}

      {/* Invalid result */}
      {validationResult && !validationResult.valid && (
        <div className="gp-result gp-result--invalid">
          <div className="gp-result__header gp-result__header--invalid">
            <Icon name="bx-x-circle" /> {t("validation.invalid")} —{" "}
            {validationResult.reason}
          </div>
          <p className="gp-time-past" style={{ marginTop: "0.8rem" }}>
            {t("validation.invalidHelp")}
          </p>
          <Button
            label={t("tryAnother")}
            className="btn btn-default btn-sm"
            onClick={props.handleDismissValidation}
            style={{ marginTop: "1.2rem" }}
          />
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// Create Pass Modal (Admin)
// ══════════════════════════════════════════════════════════════════════════════

function CreatePassModal(
  props: VisitorRequestsViewProps & { t: ReturnType<typeof useTranslations> }
) {
  const { t, isCreateModalOpen, form, isSubmitting, unitOptions } = props;
  const { hasFeature } = useEntitlements();
  const smsIncluded = hasFeature("smsService");

  if (!isCreateModalOpen) return null;

  return (
    <Modal
      isOpen={isCreateModalOpen}
      onClose={props.handleCloseCreateModal}
      size="large"
    >
      <Form onSubmit={props.handleSubmitPass} id="create-admin-pass-form">
        <ModalHeader
          title={t("issuePassTitle")}
          onClose={props.handleCloseCreateModal}
        />

        <ModalContent className="resource-form user-modal-content">
          <FormSection title="Visitor">
            <div className="form-fields">
              <FormField
                error={{
                  msg: form.errors.visitorName as string,
                  touched: form.isTouched("visitorName"),
                }}
              >
                <FormLabel
                  htmlFor="visitorName"
                  label="Visitor Name"
                  required
                />
                <FormInput
                  type="text"
                  id="visitorName"
                  name="visitorName"
                  placeholder="Visitor's full name"
                  value={form.values.visitorName}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    form.setFieldValue("visitorName", e.target.value)
                  }
                  onBlur={() => form.validateField("visitorName")}
                  disabled={isSubmitting}
                  hasError={
                    !!form.errors.visitorName && form.isTouched("visitorName")
                  }
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="purpose" label="Purpose" />
                <Select
                  id="purpose"
                  name="purpose"
                  options={PURPOSE_OPTIONS}
                  value={form.values.purpose || ""}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    form.setFieldValue("purpose", e.target.value)
                  }
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Location & Host">
            <div className="form-fields">
              <FormField
                error={{
                  msg: form.errors.propertyId as string,
                  touched: form.isTouched("propertyId"),
                }}
              >
                <FormLabel htmlFor="propertyId" label="Property" required />
                <Select
                  id="propertyId"
                  name="propertyId"
                  placeholder="Select property"
                  options={props.propertyOptions}
                  value={form.values.propertyId}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    form.setFieldValue("propertyId", e.target.value)
                  }
                  disabled={isSubmitting}
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="unitId" label="Unit (optional)" />
                <Select
                  id="unitId"
                  name="unitId"
                  placeholder="Select unit (optional)"
                  options={unitOptions}
                  value={form.values.unitId || ""}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    form.setFieldValue("unitId", e.target.value)
                  }
                  disabled={isSubmitting || !form.values.propertyId}
                />
              </FormField>
            </div>
            <div className="form-fields">
              <FormField
                error={{
                  msg: form.errors.hostName as string,
                  touched: form.isTouched("hostName"),
                }}
              >
                <FormLabel htmlFor="hostName" label="Host Name" required />
                <FormInput
                  type="text"
                  id="hostName"
                  name="hostName"
                  placeholder="Who is hosting?"
                  value={form.values.hostName}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    form.setFieldValue("hostName", e.target.value)
                  }
                  onBlur={() => form.validateField("hostName")}
                  disabled={isSubmitting}
                  hasError={
                    !!form.errors.hostName && form.isTouched("hostName")
                  }
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="hostPhone" label="Host Phone" />
                <FormInput
                  type="tel"
                  id="hostPhone"
                  name="hostPhone"
                  placeholder="+1 (___) ___-____"
                  value={form.values.hostPhone || ""}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    form.setFieldValue("hostPhone", e.target.value)
                  }
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection
            title="Delivery"
            description="How the visitor receives the access code"
          >
            <div className="form-fields">
              <FormField
                error={{
                  msg: form.errors.sendViaSms as string,
                  touched: form.isTouched("sendViaSms"),
                }}
              >
                <FormLabel
                  htmlFor="deliveryMethod"
                  label="Send code via"
                  required
                />
                <Select
                  id="deliveryMethod"
                  name="deliveryMethod"
                  placeholder="Select method"
                  options={[
                    ...(smsIncluded
                      ? [{ value: "sms", label: "Text message (SMS)" }]
                      : []),
                    { value: "email", label: "Email" },
                  ]}
                  value={
                    form.values.sendViaSms
                      ? "sms"
                      : form.values.sendViaEmail
                        ? "email"
                        : ""
                  }
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                    form.setFieldValue("sendViaSms", e.target.value === "sms");
                    form.setFieldValue(
                      "sendViaEmail",
                      e.target.value === "email"
                    );
                  }}
                  disabled={isSubmitting}
                />
              </FormField>
              <FormField>
                <FormLabel htmlFor="expiryMinutes" label="Code valid for" />
                <Select
                  id="expiryMinutes"
                  name="expiryMinutes"
                  options={EXPIRY_OPTIONS.map((o) => ({
                    value: String(o.value),
                    label: o.label,
                  }))}
                  value={String(form.values.expiryMinutes)}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    form.setFieldValue("expiryMinutes", Number(e.target.value))
                  }
                  disabled={isSubmitting}
                />
              </FormField>
            </div>

            {form.values.sendViaSms && (
              <div className="form-fields single-column">
                <FormField
                  error={{
                    msg: form.errors.visitorPhone as string,
                    touched: form.isTouched("visitorPhone"),
                  }}
                >
                  <FormLabel
                    htmlFor="visitorPhone"
                    label="Visitor Phone"
                    required
                  />
                  <FormInput
                    type="tel"
                    id="visitorPhone"
                    name="visitorPhone"
                    placeholder="+1 (___) ___-____"
                    value={form.values.visitorPhone || ""}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      form.setFieldValue("visitorPhone", e.target.value)
                    }
                    onBlur={() => form.validateField("visitorPhone")}
                    disabled={isSubmitting}
                    hasError={
                      !!form.errors.visitorPhone &&
                      form.isTouched("visitorPhone")
                    }
                  />
                </FormField>
              </div>
            )}

            {form.values.sendViaEmail && (
              <div className="form-fields single-column">
                <FormField
                  error={{
                    msg: form.errors.visitorEmail as string,
                    touched: form.isTouched("visitorEmail"),
                  }}
                >
                  <FormLabel
                    htmlFor="visitorEmail"
                    label="Visitor Email"
                    required
                  />
                  <FormInput
                    type="email"
                    id="visitorEmail"
                    name="visitorEmail"
                    placeholder="visitor@email.com"
                    value={form.values.visitorEmail || ""}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      form.setFieldValue("visitorEmail", e.target.value)
                    }
                    onBlur={() => form.validateField("visitorEmail")}
                    disabled={isSubmitting}
                    hasError={
                      !!form.errors.visitorEmail &&
                      form.isTouched("visitorEmail")
                    }
                  />
                </FormField>
              </div>
            )}

            <div className="form-fields single-column">
              <FormField>
                <FormLabel htmlFor="hostNotes" label={t("form.hostNotes")} />
                <TextArea
                  id="hostNotes"
                  name="hostNotes"
                  maxLength={500}
                  rows={2}
                  value={form.values.hostNotes ?? ""}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    form.setFieldValue("hostNotes", e.target.value)
                  }
                  placeholder="Any instructions for security staff (optional)"
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          </FormSection>
        </ModalContent>

        <ModalFooter>
          <Button
            type="button"
            className="btn btn-default"
            onClick={props.handleCloseCreateModal}
            disabled={isSubmitting}
            label="Cancel"
          />
          <Button
            type="submit"
            className="btn btn-primary"
            loading={isSubmitting}
            loadingText="Generating..."
            label={t("generateCode")}
          />
        </ModalFooter>
      </Form>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// Success Modal
// ══════════════════════════════════════════════════════════════════════════════

function SuccessModal(
  props: VisitorRequestsViewProps & { t: ReturnType<typeof useTranslations> }
) {
  const { t, isSuccessModalOpen, createdPass } = props;
  if (!isSuccessModalOpen || !createdPass) return null;

  const expiryTime = getTimeRemaining(createdPass.validUntil);

  return (
    <Modal
      isOpen={isSuccessModalOpen}
      onClose={props.handleCloseSuccessModal}
      size="small"
    >
      <Modal.Header
        title={t("success.title")}
        onClose={props.handleCloseSuccessModal}
      />
      <Modal.Content>
        <div className="gp-success">
          <div className="gp-success__icon">
            <Icon name="bx-check-circle" />
          </div>
          <div className="gp-success__title">{t("success.codeGenerated")}</div>
          <div className="gp-success__code-box">
            <div className="gp-success__digits">
              {createdPass.code.split("").join(" ")}
            </div>
          </div>
          <div className="gp-success__details">
            <div className="gp-success__row">
              <span className="label">{t("table.visitor")}</span>
              <span className="value">{createdPass.visitorInfo.name}</span>
            </div>
            <div className="gp-success__row">
              <span className="label">{t("table.validUntil")}</span>
              <span className="value">
                {expiryTime.isActive
                  ? expiryTime.text
                  : formatDate(createdPass.validUntil, {
                      displayFormat: "numeric",
                    })}
              </span>
            </div>
            <div className="gp-success__row">
              <span className="label">{t("detail.sentVia")}</span>
              <span className="gp-success__delivery-badges">
                {createdPass.sentVia.map((method) => (
                  <span key={method} className="gp-success__delivery-badge">
                    {method.toUpperCase()} &#10003;
                  </span>
                ))}
              </span>
            </div>
          </div>
          <div className="gp-success__warning">{t("success.warning")}</div>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button label={t("done")} onClick={props.handleCloseSuccessModal} />
      </Modal.Footer>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// Detail Drawer
// ══════════════════════════════════════════════════════════════════════════════

function DetailDrawer(
  props: VisitorRequestsViewProps & { t: ReturnType<typeof useTranslations> }
) {
  const { t, isDetailOpen, selectedPass } = props;
  if (!isDetailOpen || !selectedPass) return null;
  const selectedUnit = selectedPass.propertyUnitId;

  const badge = GP_STATUS_BADGE_MAP[selectedPass.status];
  const expiryTime = getTimeRemaining(selectedPass.validUntil);

  return (
    <Modal
      isOpen={isDetailOpen}
      onClose={props.handleCloseDetail}
      size="medium"
    >
      <Modal.Header
        title={t("detail.title")}
        onClose={props.handleCloseDetail}
      />
      <Modal.Content>
        {/* Status bar */}
        <div className={`gp-status-bar gp-status-bar--${selectedPass.status}`}>
          <StatusBadge status={badge.status}>{badge.label}</StatusBadge>
          {expiryTime.isActive && (
            <span className="gp-status-bar__time">
              {expiryTime.text} remaining
            </span>
          )}
        </div>

        {/* Code display */}
        {(selectedPass.status === GuestPassStatus.ACTIVE ||
          selectedPass.status === GuestPassStatus.PENDING) && (
          <div className="gp-detail-code">
            <div className="gp-detail-code__code">
              {selectedPass.code.split("").join(" ")}
            </div>
            {expiryTime.isActive && (
              <div className="gp-detail-code__expires">
                Expires in {expiryTime.text}
              </div>
            )}
          </div>
        )}

        {/* Visitor info */}
        <div className="gp-detail-section">
          <div className="gp-detail-section__title">
            {t("detail.visitorInfo")}
          </div>
          <div className="gp-detail-row">
            <span className="label">Name</span>
            <span className="value">{selectedPass.visitorInfo.name}</span>
          </div>
          {selectedPass.visitorInfo.phone && (
            <div className="gp-detail-row">
              <span className="label">Phone</span>
              <span className="value">{selectedPass.visitorInfo.phone}</span>
            </div>
          )}
          {selectedPass.visitorInfo.email && (
            <div className="gp-detail-row">
              <span className="label">Email</span>
              <span className="value">{selectedPass.visitorInfo.email}</span>
            </div>
          )}
          {selectedPass.purpose && (
            <div className="gp-detail-row">
              <span className="label">Purpose</span>
              <span className="value">{selectedPass.purpose}</span>
            </div>
          )}
          {selectedPass.hostNotes && (
            <div className="gp-detail-row">
              <span className="label">{t("form.hostNotes")}</span>
              <span className="value">{selectedPass.hostNotes}</span>
            </div>
          )}
        </div>

        {/* Host info */}
        <div className="gp-detail-section">
          <div className="gp-detail-section__title">{t("detail.hostInfo")}</div>
          <div className="gp-detail-row">
            <span className="label">Host</span>
            <span className="value">
              {getGuestPassHostName(selectedPass) || "—"}
            </span>
          </div>
          {selectedPass.hostInfo?.phone && (
            <div className="gp-detail-row">
              <span className="label">Phone</span>
              <span className="value">{selectedPass.hostInfo.phone}</span>
            </div>
          )}
          {selectedUnit && (
            <div className="gp-detail-row">
              <span className="label">Unit</span>
              <span className="value">{selectedUnit.unitNumber}</span>
            </div>
          )}
        </div>

        {/* Property */}
        <div className="gp-detail-section">
          <div className="gp-detail-section__title">
            {t("detail.propertyInfo")}
          </div>
          <div className="gp-detail-row">
            <span className="label">Name</span>
            <span className="value">
              {selectedPass.propertyId?.name || "—"}
            </span>
          </div>
        </div>

        {/* Delivery */}
        <div className="gp-detail-section">
          <div className="gp-detail-section__title">{t("detail.delivery")}</div>
          <div className="gp-detail-row">
            <span className="label">{t("detail.sentVia")}</span>
            <span className="value">
              {selectedPass.sentVia.map((method) => (
                <span
                  key={method}
                  className={`gp-delivery-badge gp-delivery-badge--${
                    selectedPass.deliveryStatus[
                      method as keyof typeof selectedPass.deliveryStatus
                    ] || "pending"
                  }`}
                  style={{ marginLeft: "0.4rem" }}
                >
                  {method.toUpperCase()}{" "}
                  {selectedPass.deliveryStatus[
                    method as keyof typeof selectedPass.deliveryStatus
                  ] === "sent"
                    ? "✓"
                    : ""}
                </span>
              ))}
            </span>
          </div>
        </div>

        {/* Audit */}
        <div className="gp-detail-section">
          <div className="gp-detail-section__title">{t("detail.audit")}</div>
          <div className="gp-detail-row">
            <span className="label">{t("detail.createdAt")}</span>
            <span className="value">
              {formatDate(selectedPass.createdAt, { displayFormat: "numeric" })}
            </span>
          </div>
          <div className="gp-detail-row">
            <span className="label">{t("detail.acknowledged")}</span>
            <span className="value">
              {selectedPass.isAcknowledged
                ? formatDate(selectedPass.acknowledgedAt!, {
                    displayFormat: "numeric",
                  })
                : t("detail.notYet")}
            </span>
          </div>
          {selectedPass.usedAt && (
            <div className="gp-detail-row">
              <span className="label">{t("detail.validated")}</span>
              <span className="value">
                {formatDate(selectedPass.usedAt, { displayFormat: "numeric" })}
              </span>
            </div>
          )}
        </div>

        {/* Revoke button */}
        {(selectedPass.status === GuestPassStatus.ACTIVE ||
          selectedPass.status === GuestPassStatus.PENDING) && (
          <Button
            label={t("revokePass")}
            className="btn btn-default gp-revoke-btn"
            onClick={() => {
              props.handleRevoke(selectedPass);
              props.handleCloseDetail();
            }}
          />
        )}
      </Modal.Content>
    </Modal>
  );
}

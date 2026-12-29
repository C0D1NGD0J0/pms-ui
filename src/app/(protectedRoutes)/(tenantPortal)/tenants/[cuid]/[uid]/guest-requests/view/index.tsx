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
import type { CreateGuestPassFormValues } from "@validations/guestPass.validations";
import type {
  IGuestPassStats,
  IGuestPass,
} from "@interfaces/guestPass.interface";
import {
  PURPOSE_OPTIONS,
  EXPIRY_OPTIONS,
} from "@validations/guestPass.validations";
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

function maskCode(code: string): string {
  if (code.length < 6) return code;
  return `${code[0]}${code[1]}****${code[code.length - 2]}${code[code.length - 1]}`;
}

function getTimeRemaining(validUntil: string): {
  text: string;
  isActive: boolean;
} {
  const diff = new Date(validUntil).getTime() - Date.now();
  if (diff <= 0) return { text: "", isActive: false };

  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return { text: `${mins} min remaining`, isActive: true };

  const hrs = Math.floor(mins / 60);
  const remainMins = mins % 60;
  return {
    text:
      remainMins > 0
        ? `${hrs} hr ${remainMins} min remaining`
        : `${hrs} hr remaining`,
    isActive: true,
  };
}

interface GuestRequestsViewProps {
  cuid: string;
  uid: string;
  stats: IGuestPassStats;
  filteredPasses: IGuestPass[];
  isLoading: boolean;
  statusFilter: string;
  searchQuery: string;
  hasActiveFilters: boolean;
  statusOptions: { value: string; label: string }[];
  isCreateModalOpen: boolean;
  isSuccessModalOpen: boolean;
  createdPass: IGuestPass | null;
  isSubmitting: boolean;
  form: UseFormReturnType<CreateGuestPassFormValues>;
  handleStatusFilter: (e: React.ChangeEvent<HTMLSelectElement>) => void;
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
  isPendingDeactivation: boolean;
}

export function GuestRequestsView({
  stats,
  filteredPasses,
  isLoading,
  statusFilter,
  hasActiveFilters,
  statusOptions,
  isCreateModalOpen,
  isSuccessModalOpen,
  createdPass,
  isSubmitting,
  form,
  handleStatusFilter,
  handleSearch,
  handleClearFilters,
  handleOpenCreateModal,
  handleCloseCreateModal,
  handleSubmitPass,
  handleCloseSuccessModal,
  handleRevoke,
  revokeTarget,
  isRevoking,
  handleCloseRevoke,
  handleConfirmRevoke,
  isPendingDeactivation,
}: GuestRequestsViewProps) {
  const t = useTranslations("guestPass");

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
        title: t("table.property"),
        dataIndex: "propertyId",
        render: (_: unknown, record: IGuestPass) => {
          const unit = record.propertyUnitId;
          return (
            <span>
              {record.propertyId?.name || "—"}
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
        render: (value: string, record: IGuestPass) => (
          <span
            className={`gp-code ${
              record.status !== GuestPassStatus.ACTIVE ? "gp-code--masked" : ""
            }`}
          >
            {maskCode(value)}
          </span>
        ),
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
              return <span className="gp-time-remaining">{time.text}</span>;
            }
          }

          if (record.status === GuestPassStatus.USED && record.usedAt) {
            return (
              <span className="gp-time-past">
                {formatDate(record.usedAt, { displayFormat: "numeric" })}
              </span>
            );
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
        width: 60,
        render: (_: unknown, record: IGuestPass) => {
          if (
            record.status === GuestPassStatus.ACTIVE ||
            record.status === GuestPassStatus.PENDING
          ) {
            return (
              <Button
                variant="plain"
                className="gp-clear-btn"
                title={t("revokePass")}
                onClick={() => handleRevoke(record)}
                type="button"
              >
                <Icon name="bx-x" />
              </Button>
            );
          }
          return null;
        },
      },
    ],
    [t, handleRevoke]
  );

  const filters = (
    <>
      <div className="search-bar">
        <FormInput
          name="search"
          placeholder={t("filters.searchVisitor")}
          className="search-input"
          onChange={handleSearch}
        />
        <Button variant="plain" className="search-btn" type="button">
          <Icon name="bx-search" />
        </Button>
      </div>
      <Select
        id="status-filter"
        name="statusFilter"
        placeholder={t("filters.allStatus")}
        options={statusOptions}
        value={statusFilter}
        onChange={handleStatusFilter}
      />
      {hasActiveFilters && (
        <Button
          variant="plain"
          className="gp-clear-btn"
          onClick={handleClearFilters}
          type="button"
          title={t("filters.clear")}
        >
          <Icon name="bx-x" />
        </Button>
      )}
    </>
  );

  return (
    <div className="page tenant-portal-guest-passes">
      <PageHeader
        title={t("tenantTitle")}
        subtitle={t("tenantSubtitle")}
        withBreadcrumb={false}
        headerBtn={
          <Button
            className="btn-primary"
            label={t("createPass")}
            onClick={handleOpenCreateModal}
            disabled={isPendingDeactivation}
          />
        }
      />

      <div className="page-content">
        {/* ── Stat Cards ──────────────────────────────────────────────── */}
        <CardGrid>
          <Card
            label={t("cards.active")}
            value={stats.active}
            icon={<Icon name="bx-check-circle" />}
            color={stats.active > 0 ? "success" : undefined}
          />
          <Card
            label={t("cards.usedThisMonth")}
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

        {/* ── Table ───────────────────────────────────────────────────── */}
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <Table<IGuestPass>
                columns={columns}
                dataSource={filteredPasses}
                loading={isLoading}
                rowKey="vpuid"
                withHeader
                headerTitle={t("title")}
                customFilters={filters}
                emptyText={
                  <EmptyState
                    icon={{ name: "bx-id-card", variant: "boxicon" }}
                    title={t("empty.noPasses")}
                    description="Create a visitor pass to grant building access."
                    action={
                      !isPendingDeactivation ? (
                        <Button
                          className="btn btn-primary btn-sm"
                          label={t("createPass")}
                          onClick={handleOpenCreateModal}
                          icon={<Icon name="bx-plus" />}
                        />
                      ) : undefined
                    }
                  />
                }
                pagination={{
                  pageSize: 10,
                  showSizeChanger: false,
                  showTotal: (total: number) =>
                    `${total} pass${total !== 1 ? "es" : ""}`,
                }}
              />
            </Panel>
          </PanelsWrapper>
        </div>
      </div>

      <CreateGuestPassModal
        isOpen={isCreateModalOpen}
        onClose={handleCloseCreateModal}
        onSubmit={handleSubmitPass}
        form={form}
        isSubmitting={isSubmitting}
        t={t}
      />

      {/* ── Success Modal ─────────────────────────────────────────────── */}
      <PassSuccessModal
        isOpen={isSuccessModalOpen}
        onClose={handleCloseSuccessModal}
        pass={createdPass}
        t={t}
      />

      {/* ── Revoke Confirm ────────────────────────────────────────────── */}
      <RevokeGuestPassModal
        isOpen={!!revokeTarget}
        visitorName={revokeTarget?.visitorInfo?.name}
        isRevoking={isRevoking}
        onClose={handleCloseRevoke}
        onConfirm={handleConfirmRevoke}
      />
    </div>
  );
}

function CreateGuestPassModal({
  isOpen,
  onClose,
  onSubmit,
  form,
  isSubmitting,
  t,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  form: UseFormReturnType<CreateGuestPassFormValues>;
  isSubmitting: boolean;
  t: ReturnType<typeof useTranslations>;
}) {
  const { hasFeature } = useEntitlements();
  const smsIncluded = hasFeature("smsService");

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium">
      <Form onSubmit={onSubmit} id="create-guest-pass-form">
        <ModalHeader title={t("createPass")} onClose={onClose} />

        <ModalContent className="resource-form user-modal-content">
          <FormSection title="Visitor">
            <div className="form-row-2">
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

          <FormSection
            title="Delivery"
            description="How the visitor receives the access code"
          >
            <div className="form-row-2">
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

          <div className="modal-notice">
            <i className="bx bx-info-circle" />
            <p>{t("form.deliveryInfo")}</p>
          </div>
        </ModalContent>

        <ModalFooter>
          <Button
            type="button"
            className="btn btn-default"
            onClick={onClose}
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

function PassSuccessModal({
  isOpen,
  onClose,
  pass,
  t,
}: {
  isOpen: boolean;
  onClose: () => void;
  pass: IGuestPass | null;
  t: ReturnType<typeof useTranslations>;
}) {
  if (!pass) return null;

  const expiryTime = getTimeRemaining(pass.validUntil);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small" destroyOnHidden>
      <Modal.Header title={t("success.title")} onClose={onClose} />
      <Modal.Content>
        <div className="gp-success">
          <div className="gp-success__icon">
            <Icon name="bx-check-circle" />
          </div>
          <div className="gp-success__title">{t("success.codeGenerated")}</div>

          <div className="gp-success__code-box">
            <div className="gp-success__digits">
              {pass.code.split("").join(" ")}
            </div>
          </div>

          <div className="gp-success__details">
            <div className="gp-success__row">
              <span className="label">{t("table.visitor")}</span>
              <span className="value">{pass.visitorInfo.name}</span>
            </div>
            <div className="gp-success__row">
              <span className="label">{t("table.validUntil")}</span>
              <span className="value">
                {expiryTime.isActive
                  ? expiryTime.text
                  : formatDate(pass.validUntil, { displayFormat: "numeric" })}
              </span>
            </div>
            <div className="gp-success__row">
              <span className="label">{t("detail.sentVia")}</span>
              <span className="gp-success__delivery-badges">
                {pass.sentVia.map((method) => (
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
        <Button label={t("done")} onClick={onClose} />
      </Modal.Footer>
    </Modal>
  );
}

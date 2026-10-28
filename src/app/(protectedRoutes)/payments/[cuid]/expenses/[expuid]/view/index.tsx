"use client";

import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import type { ExpenseItem } from "@src/interfaces";
import { PageHeader } from "@components/PageElements";
import { formatCurrency, formatDate } from "@utils/index";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { formatCategory } from "../hook/useExpenseDetailLogic";
import { EditExpenseModal } from "../components/EditExpenseModal";
import { AttachReceiptModal } from "../components/AttachReceiptModal";

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  bank_transfer: "Bank Transfer",
  check: "Check",
  cash: "Cash",
  card: "Card",
  other: "Other",
};

interface ExpenseDetailViewProps {
  cuid: string;
  expuid: string;
  expense: ExpenseItem | null;
  isLoading: boolean;
  isDeleting: boolean;
  showEditModal: boolean;
  setShowEditModal: (v: boolean) => void;
  showDeleteConfirm: boolean;
  setShowDeleteConfirm: (v: boolean) => void;
  breadcrumbItems: { title: string; href?: string }[];
  canEdit: boolean;
  canDelete: boolean;
  hasReceipt: boolean;
  handleBack: () => void;
  handleDelete: () => void;
  handleViewReceipt: () => void;
  showReceiptModal: boolean;
  setShowReceiptModal: (v: boolean) => void;
  attachReceipt: (file: File) => void;
  isUploadingReceipt: boolean;
  handleReceiptFileError: (message: string) => void;
  ExternalLinkModal: React.ReactNode;
}

export function ExpenseDetailView({
  cuid,
  expense,
  isLoading,
  isDeleting,
  showEditModal,
  setShowEditModal,
  showDeleteConfirm,
  setShowDeleteConfirm,
  breadcrumbItems,
  canEdit,
  canDelete,
  hasReceipt,
  handleBack,
  handleDelete,
  handleViewReceipt,
  showReceiptModal,
  setShowReceiptModal,
  attachReceipt,
  isUploadingReceipt,
  handleReceiptFileError,
  ExternalLinkModal,
}: ExpenseDetailViewProps) {
  if (isLoading) {
    return (
      <div className="page-container">
        <Loading size="regular" description="Loading expense details..." />
      </div>
    );
  }

  if (!expense) {
    return (
      <div className="page-container">
        <PageHeader
          title="Expense Not Found"
          withBreadcrumb={true}
          breadcrumbItems={breadcrumbItems}
          headerBtn={
            <Button
              label="Back to Payments"
              className="btn btn-default"
              onClick={handleBack}
              icon={<Icon name="bx-arrow-back" />}
            />
          }
        />
      </div>
    );
  }

  const propertyName = expense.property?.name;
  const unitNumber = expense.unit?.unitNumber ?? null;
  const createdByName = expense.createdBy?.displayName;
  const currency = expense.currency?.toUpperCase() || "USD";

  return (
    <div className="page-container">
      <div className="page payment-detail-page">
        {ExternalLinkModal}

        {canEdit && (
          <AttachReceiptModal
            isOpen={showReceiptModal}
            hasReceipt={hasReceipt}
            isUploading={isUploadingReceipt}
            onClose={() => setShowReceiptModal(false)}
            onUpload={attachReceipt}
            onError={handleReceiptFileError}
          />
        )}

        {canEdit && expense && (
          <EditExpenseModal
            cuid={cuid}
            expense={expense}
            isOpen={showEditModal}
            onClose={() => setShowEditModal(false)}
          />
        )}

        <PageHeader
          title={expense.description || "Expense Detail"}
          withBreadcrumb={true}
          breadcrumbItems={breadcrumbItems}
          headerBtn={
            <div className="btn-group">
              <Button
                label="Back"
                className="btn btn-default"
                onClick={handleBack}
                disabled={isDeleting}
                icon={<Icon name="bx-arrow-back" />}
              />
              {hasReceipt && (
                <Button
                  label="View Receipt"
                  className="btn btn-default"
                  onClick={handleViewReceipt}
                  disabled={isDeleting}
                  icon={<Icon name="bx-file" />}
                />
              )}
              {canEdit && (
                <Button
                  label={hasReceipt ? "Replace Receipt" : "Attach Receipt"}
                  className="btn btn-default"
                  onClick={() => setShowReceiptModal(true)}
                  disabled={isDeleting}
                  icon={<Icon name="bx-paperclip" />}
                />
              )}
              {canEdit && (
                <Button
                  label="Edit"
                  className="btn btn-primary"
                  onClick={() => setShowEditModal(true)}
                  disabled={isDeleting}
                  icon={<Icon name="bx-edit" />}
                />
              )}
              {canDelete && (
                <Button
                  label="Delete"
                  className="btn btn-danger"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={isDeleting}
                  icon={<Icon name="bx-trash" />}
                />
              )}
            </div>
          }
        />

        {/* Delete confirmation */}
        {showDeleteConfirm && (
          <div className="flex-row">
            <div className="alert alert--warning">
              <Icon name="bx-error-circle" />
              <span>
                Are you sure you want to delete this expense? This action cannot
                be undone.
              </span>
              <div className="btn-group" style={{ marginLeft: "auto" }}>
                <Button
                  label="Keep"
                  className="btn btn-default"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  icon={<Icon name="bx-x" />}
                />
                <Button
                  label={isDeleting ? "Deleting..." : "Confirm Delete"}
                  className="btn btn-danger"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  icon={<Icon name="bx-check" />}
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Expense Details" }} />
              <PanelContent>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-label">Category</span>
                    <span className="detail-value">
                      {formatCategory(expense.category)}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Amount</span>
                    <span className="detail-value">
                      {formatCurrency(expense.amount, currency)}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Date</span>
                    <span className="detail-value">
                      {formatDate(expense.date, {
                        displayFormat: "shortMonth",
                      })}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Property</span>
                    <span className="detail-value">
                      {propertyName || "N/A"}
                    </span>
                  </div>
                  {unitNumber && (
                    <div className="detail-row">
                      <span className="detail-label">Unit</span>
                      <span className="detail-value">{unitNumber}</span>
                    </div>
                  )}
                  <div className="detail-row">
                    <span className="detail-label">Payment Method</span>
                    <span className="detail-value">
                      {PAYMENT_METHOD_LABELS[expense.paymentMethod] ||
                        formatCategory(expense.paymentMethod)}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Vendor</span>
                    <span className="detail-value">
                      {expense.vendor || "—"}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Created By</span>
                    <span className="detail-value">{createdByName || "—"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Created</span>
                    <span className="detail-value">
                      {formatDate(expense.createdAt, {
                        displayFormat: "shortMonth",
                      })}
                    </span>
                  </div>
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>

          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Notes & Receipt" }} />
              <PanelContent>
                <div className="detail-grid">
                  <div style={{ padding: "1.2rem 2rem" }}>
                    <h4
                      className="detail-label"
                      style={{ marginBottom: "0.8rem" }}
                    >
                      Notes
                    </h4>
                    {expense.notes?.html ? (
                      <div
                        dangerouslySetInnerHTML={{
                          __html: expense.notes.html,
                        }}
                      />
                    ) : expense.notes?.text ? (
                      <p>{expense.notes.text}</p>
                    ) : (
                      <p className="text-grey">No notes</p>
                    )}
                  </div>

                  <div
                    style={{
                      padding: "1.2rem 2rem",
                      borderTop: "1px solid rgba(128,128,128,0.1)",
                    }}
                  >
                    <h4
                      className="detail-label"
                      style={{ marginBottom: "0.8rem" }}
                    >
                      Receipt
                    </h4>
                    {hasReceipt ? (
                      <Button
                        label={expense.receipt?.filename || "View Receipt"}
                        className="btn btn-default btn-sm"
                        onClick={handleViewReceipt}
                        icon={<Icon name="bx-link-external" />}
                      />
                    ) : (
                      <p className="text-grey">No receipt attached</p>
                    )}
                  </div>
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      </div>
    </div>
  );
}

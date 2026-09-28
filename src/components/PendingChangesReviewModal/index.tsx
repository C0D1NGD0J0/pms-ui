"use client";
import React, { useState } from "react";
import { Button } from "@components/FormElements";
import { Modal } from "@components/FormElements/Modal";
import { formatDistanceToNow, isValid } from "date-fns";
import { useNotification } from "@hooks/useNotification";
import { TextArea } from "@components/FormElements/TextArea";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

export type EntityType = "property" | "lease" | "unit";

interface PendingChangesReviewModalProps {
  visible: boolean;
  entityType: EntityType;
  entity: any;
  pendingChanges: any;
  requesterName: string;
  onSuccess: () => void;
  onCancel: () => void;
  onApprove: (notes?: string) => Promise<void>;
  onReject: (reason: string) => Promise<void>;
  isLoading?: boolean;
}

// ── Field label lookup ──────────────────────────────────────────────
// Single map replaces 8 per-category format functions.
// Keys are either "parentSection.fieldName" or bare "fieldName".
const FIELD_LABELS: Record<string, string> = {
  // specifications
  "specifications.bedrooms": "Bedrooms",
  "specifications.bathrooms": "Bathrooms",
  "specifications.totalArea": "Total Area",
  "specifications.lotSize": "Lot Size",
  "specifications.floors": "Number of Floors",
  "specifications.garageSpaces": "Garage Spaces",
  "specifications.maxOccupants": "Maximum Occupants",
  // fees / financials
  "fees.rentAmount": "Monthly Rent",
  "fees.managementFees": "Management Fees",
  "fees.securityDeposit": "Security Deposit",
  "fees.currency": "Currency",
  "fees.rentDueDay": "Rent Due Day",
  "financialDetails.rentAmount": "Monthly Rent",
  "financialDetails.managementFees": "Management Fees",
  "financialDetails.securityDeposit": "Security Deposit",
  "financialDetails.currency": "Currency",
  "financialDetails.rentDueDay": "Rent Due Day",
  // address
  "address.fullAddress": "Full Address",
  "address.street": "Street Address",
  "address.city": "City",
  "address.state": "State/Province",
  "address.country": "Country",
  "address.zipCode": "ZIP/Postal Code",
  // duration
  "duration.startDate": "Lease Start Date",
  "duration.endDate": "Lease End Date",
  "duration.leaseTerm": "Lease Term",
  "duration.renewalOptions": "Renewal Options",
  // tenant
  "tenant.fullname": "Tenant Name",
  "tenant.email": "Tenant Email",
  "tenant.phone": "Tenant Phone",
  "tenant.emergencyContact": "Emergency Contact",
  "coTenants.fullname": "Tenant Name",
  "coTenants.email": "Tenant Email",
  "coTenants.phone": "Tenant Phone",
  "coTenants.emergencyContact": "Emergency Contact",
  // property
  "property.name": "Property Name",
  "property.address": "Property Address",
  // amenities
  "amenities.parking": "Parking Available",
  "amenities.pool": "Swimming Pool",
  "amenities.gym": "Fitness Center",
  "amenities.laundry": "Laundry Facilities",
  "amenities.elevator": "Elevator",
  "amenities.balcony": "Balcony/Patio",
  "amenities.storage": "Storage Unit",
  "amenities.petFriendly": "Pet Friendly",
  // primitives
  description: "Description",
  propertyType: "Property Type",
  status: "Status",
  occupancyStatus: "Occupancy Status",
  yearBuilt: "Year Built",
  leaseNumber: "Lease Number",
  unitNumber: "Unit Number",
};

const ENTITY_TITLES: Record<EntityType, string> = {
  property: "Property Changes Review",
  lease: "Lease Changes Review",
  unit: "Unit Changes Review",
};

const HIDDEN_KEYS = new Set(["updatedBy", "updatedAt", "displayName"]);

/** camelCase → Title Case */
const humanize = (s: string): string =>
  s
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();

const formatFieldLabel = (key: string, entityType: EntityType): string => {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];

  // "name" is ambiguous — prefix with entity type
  if (key === "name") {
    const prefix = entityType.charAt(0).toUpperCase() + entityType.slice(1);
    return `${prefix} Name`;
  }

  // For nested keys not in the map, humanize the last segment
  const leaf = key.includes(".") ? key.split(".").pop()! : key;
  return humanize(leaf);
};

const formatValue = (value: any): string => {
  if (value === null || value === undefined) return "Not set";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
};

const getNestedValue = (obj: any, path: string): any =>
  path.split(".").reduce((curr, key) => curr?.[key], obj);

const formatRequestedAt = (updatedAt: unknown): string | null => {
  if (!updatedAt) return null;
  const requestedAt = new Date(updatedAt as string | number | Date);
  if (!isValid(requestedAt)) return null;
  return formatDistanceToNow(requestedAt, { addSuffix: true });
};

const getEntityName = (entityType: EntityType, entity: any): string => {
  switch (entityType) {
    case "property":
      return entity.name || "Property";
    case "lease":
      return entity.leaseNumber ? `Lease #${entity.leaseNumber}` : "Lease";
    case "unit":
      return entity.unitNumber || "Unit";
    default:
      return "Entity";
  }
};

// ── Sub-component ───────────────────────────────────────────────────
const FieldChange: React.FC<{
  label: string;
  currentValue: any;
  proposedValue: any;
}> = ({ label, currentValue, proposedValue }) => (
  <div className="field-change">
    <div className="field-label">
      <strong>{label}</strong>
    </div>
    <div className="field-comparison">
      <div className="current-value">
        <div className="value-label">Current</div>
        <div className="value-content current">{formatValue(currentValue)}</div>
      </div>
      <div className="arrow">→</div>
      <div className="proposed-value">
        <div className="value-label">Proposed</div>
        <div className="value-content proposed">
          {formatValue(proposedValue)}
        </div>
      </div>
    </div>
  </div>
);

// ── Main component ──────────────────────────────────────────────────
export const PendingChangesReviewModal: React.FC<
  PendingChangesReviewModalProps
> = ({
  visible,
  entityType,
  entity,
  pendingChanges,
  requesterName,
  onSuccess,
  onCancel,
  onApprove,
  onReject,
  isLoading = false,
}) => {
  const [notes, setNotes] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);

  const permission = useUnifiedPermissions();
  const { openNotification } = useNotification();

  const handleApprove = async () => {
    try {
      await onApprove(notes.trim() || undefined);
      setNotes("");
      setShowRejectForm(false);
      onSuccess();
    } catch (error: any) {
      openNotification(
        "error",
        "Approval Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to approve changes. Please try again."
      );
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return;

    try {
      await onReject(rejectReason.trim());
      setRejectReason("");
      setShowRejectForm(false);
      onSuccess();
    } catch (error: any) {
      openNotification(
        "error",
        "Rejection Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to reject changes. Please try again."
      );
    }
  };

  const handleCancel = () => {
    setNotes("");
    setRejectReason("");
    setShowRejectForm(false);
    onCancel();
  };

  if (!entity || !pendingChanges) return null;

  const changes = Object.entries(pendingChanges.changes || {}).filter(
    ([key]) => !HIDDEN_KEYS.has(key)
  );
  const requestedAt = formatRequestedAt(entity.updatedAt);

  return (
    <Modal isOpen={visible} onClose={handleCancel} size="large">
      <Modal.Header
        title={ENTITY_TITLES[entityType] || "Changes Review"}
        onClose={handleCancel}
      />

      <Modal.Content>
        <div className="entity-changes-modal">
          <div className="header-info">
            <h3>{getEntityName(entityType, entity)}</h3>
            <p className="requester-info">
              Requested by <strong>{requesterName}</strong>
              {requestedAt && ` • ${requestedAt}`}
            </p>
          </div>

          <div className="changes-summary">
            <p>{`${changes.length} field${changes.length !== 1 ? "s" : ""} changed`}</p>
          </div>

          <div className="changes-list">
            {changes.map(([key, proposedValue]) => (
              <FieldChange
                key={key}
                label={formatFieldLabel(key, entityType)}
                currentValue={getNestedValue(entity, key)}
                proposedValue={proposedValue}
              />
            ))}
          </div>

          {!showRejectForm ? (
            permission.isManagerOrAbove && (
              <div className="action-area">
                <div className="approval-notes">
                  <label>Approval Notes (Optional)</label>
                  <TextArea
                    id="approval-notes"
                    name="approvalNotes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any notes about this approval..."
                    rows={3}
                    maxLength={500}
                  />
                </div>
              </div>
            )
          ) : (
            <div className="reject-form">
              <label>
                <strong>Rejection Reason (Required)</strong>
              </label>
              <TextArea
                id="rejection-reason"
                name="rejectionReason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Please provide a reason for rejecting these changes..."
                rows={4}
                maxLength={500}
                required
              />
            </div>
          )}
        </div>
      </Modal.Content>

      <Modal.Footer>
        {!showRejectForm ? (
          <>
            <Button
              label="Cancel"
              onClick={handleCancel}
              disabled={isLoading}
              className="btn-default"
            />
            {permission.isManagerOrAbove && (
              <>
                <Button
                  label="Reject Changes"
                  onClick={() => setShowRejectForm(true)}
                  disabled={isLoading}
                  className="btn-danger"
                />
                <Button
                  label="Approve Changes"
                  onClick={handleApprove}
                  disabled={isLoading}
                  className="btn-primary"
                />
              </>
            )}
          </>
        ) : (
          <>
            <Button
              label="Back"
              onClick={() => setShowRejectForm(false)}
              disabled={isLoading}
              className="btn-default"
            />
            <Button
              label="Confirm Rejection"
              onClick={handleReject}
              disabled={!rejectReason.trim() || isLoading}
              className="btn-danger"
            />
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
};

import Link from "next/link";
import { InfoGrid } from "@components/InfoGrid";
import { Button, Modal } from "@components/FormElements";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import {
  MR_STATUS_BADGE_MAP,
  MR_CATEGORY_LABEL,
  MR_STATUS_LABEL,
} from "@utils/statusMaps";
import type {
  MRCategory,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";

export interface SRSnapshotData {
  mruid: string;
  cuid: string;
  title: string;
  status: string;
  category?: string;
  priority?: string;
  property: string;
  vendor?: string;
  date: string;
  amount?: string;
}

interface SRSnapshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshot: SRSnapshotData | null;
  detailHref?: string; // override the default /service_requests/... link
}

export function SRSnapshotModal({
  isOpen,
  onClose,
  snapshot,
  detailHref,
}: SRSnapshotModalProps) {
  if (!snapshot) return null;

  const statusKey = snapshot.status as MRStatus;
  const badgeStatus = MR_STATUS_BADGE_MAP[statusKey] ?? "inactive";
  const statusLabel = MR_STATUS_LABEL[statusKey] ?? snapshot.status;

  const categoryLabel = snapshot.category
    ? (MR_CATEGORY_LABEL[snapshot.category as MRCategory] ?? snapshot.category)
    : "—";

  const detailUrl =
    detailHref ?? `/service_requests/${snapshot.cuid}/${snapshot.mruid}`;

  const infoItems = [
    {
      label: "Status",
      value: <StatusBadge status={badgeStatus}>{statusLabel}</StatusBadge>,
    },
    { label: "Category", value: categoryLabel },
    {
      label: "Priority",
      value: snapshot.priority ? (
        <PriorityBadge priority={snapshot.priority as MRPriority} />
      ) : (
        "—"
      ),
    },
    { label: "Property", value: snapshot.property },
    ...(snapshot.vendor
      ? [{ label: "Assigned Vendor", value: snapshot.vendor }]
      : []),
    { label: "Date Filed", value: snapshot.date },
    ...(snapshot.amount
      ? [{ label: "Invoice Amount", value: snapshot.amount }]
      : []),
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium" destroyOnHidden>
      <Modal.Header title={snapshot.title} onClose={onClose} />
      <Modal.Content>
        <InfoGrid items={infoItems} />
      </Modal.Content>
      <Modal.Footer>
        <Button label="Close" className="btn btn-outline" onClick={onClose} />
        <Link href={detailUrl} onClick={onClose}>
          <Button label="View Full Details" className="btn btn-primary" />
        </Link>
      </Modal.Footer>
    </Modal>
  );
}

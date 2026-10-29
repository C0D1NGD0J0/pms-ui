import type { Lease } from "@interfaces/lease.interface";

export type VacateRequestStatus = "pending" | "approved" | "rejected";

export interface VacateRequestDecision {
  decidedBy: string;
  decidedAt: string;
  adjustedMoveOutDate?: string;
  rejectionReason?: string;
}

export interface VacateRequest {
  status: VacateRequestStatus;
  requestedMoveOutDate: string;
  reason: string;
  submittedAt: string;
  decision?: VacateRequestDecision;
}

export interface SubmitVacateRequestPayload {
  requestedMoveOutDate: string;
  reason: string;
}

export interface DecideVacateRequestPayload {
  approved: boolean;
  adjustedMoveOutDate?: string;
  rejectionReason?: string;
}

export type OffboardingStepStatus =
  | "completed"
  | "in_progress"
  | "pending"
  | "skipped";

export interface OffboardingStep {
  key: string;
  label: string;
  status: OffboardingStepStatus;
  date?: string;
  description?: string;
}

export interface OffboardingStatus {
  leaseTerminated: boolean;
  terminationDate?: string;
  paymentsCancelled: boolean;
  notificationSent: boolean;
  inspectionStatus: string | null;
  inspectionScheduledDate?: string;
  depositRefundStatus: "pending" | "refunded" | "not_applicable";
  depositAmount?: number;
  tenantDeactivated: boolean;
}

export interface PendingVacateRequest {
  luid: string;
  leaseNumber: string;
  tenantName: string;
  propertyName: string;
  unitNumber?: string;
  requestedMoveOutDate: string;
  submittedAt: string;
  reason: string;
}

export interface RenewalRequest {
  status: "pending" | "approved" | "rejected";
  requestedTermMonths: number;
  message?: string;
  submittedAt: string;
  holdUntil?: string;
  decision?: {
    decidedBy: string;
    decidedAt: string;
    rejectionReason?: string;
  };
}

export interface SubmitRenewalRequestPayload {
  requestedTermMonths: number;
  message?: string;
}

export interface DecideRenewalRequestPayload {
  approved: boolean;
  rejectionReason?: string;
}

export interface DecideRenewalRequestResult {
  lease: Lease;
  // The draft renewal created on approval (or the one already drafted); null when rejected
  renewalLuid: string | null;
}

export interface PendingRenewalRequest {
  luid: string;
  leaseNumber: string;
  tenant: { uid: string; email: string; fullName: string };
  property: {
    pid: string;
    name: string;
    address: string;
    unitNumber?: string;
    puid?: string;
  };
  requestedTermMonths: number;
  message?: string;
  submittedAt: string;
  holdUntil?: string;
  currentEndDate: string;
}

export interface ActiveOffboarding {
  luid: string;
  leaseNumber: string;
  tenantName: string;
  propertyName: string;
  unitNumber?: string;
  currentStep: string;
  status: OffboardingStepStatus;
  terminationDate: string;
}

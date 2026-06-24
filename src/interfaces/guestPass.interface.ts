// ── Enums ─────────────────────────────────────────────────────────────────────

export enum GuestPassStatus {
  PENDING = "pending",
  ACTIVE = "active",
  USED = "used",
  EXPIRED = "expired",
  REVOKED = "revoked",
}

export enum DeliveryMethod {
  SMS = "sms",
  EMAIL = "email",
}

export enum DeliveryStatusEnum {
  PENDING = "pending",
  SENT = "sent",
  FAILED = "failed",
}

// ── Core Interfaces ───────────────────────────────────────────────────────────

export interface IGuestPass {
  _id: string;
  gpuid: string;
  cuid: string;
  code: string;

  // Property linkage
  propertyId: string;
  unitId?: string;

  // Visitor details
  visitorName: string;
  visitorPhone?: string;
  visitorEmail?: string;
  purpose?: string;

  // Host information
  createdBy: string;
  hostName: string;
  hostPhone?: string;

  // Validity
  validFrom: string;
  validUntil: string;
  expiryMinutes: number;

  // Status
  status: GuestPassStatus;

  // Usage tracking
  usedAt?: string;
  validatedBy?: string;
  entryNotes?: string;

  // Delivery tracking
  sentVia: DeliveryMethod[];
  sentAt?: string;
  deliveryStatus: {
    sms?: DeliveryStatusEnum;
    email?: DeliveryStatusEnum;
  };

  // Acknowledgment
  isAcknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;

  // Revocation
  revokedAt?: string;
  revokedBy?: string;
  revokedReason?: string;

  // Timestamps
  createdAt: string;
  updatedAt: string;

  // Populated fields (from API joins)
  property?: {
    name: string;
    puid: string;
    address?: { fullAddress?: string };
  };
  unit?: {
    unitNumber: string;
    puid: string;
    floor?: string;
  };
  creator?: {
    email: string;
    uid: string;
    role?: string;
    fullName?: string;
  };
}

// ── Stats ─────────────────────────────────────────────────────────────────────

export interface IGuestPassStats {
  active: number;
  pending: number;
  used: number;
  expired: number;
  revoked: number;
  unacknowledged: number;
  total: number;
}

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface ICreateGuestPassDTO {
  propertyId: string;
  unitId?: string;
  visitorName: string;
  visitorPhone?: string;
  visitorEmail?: string;
  purpose?: string;
  expiryMinutes?: number;
  sendViaSms: boolean;
  sendViaEmail: boolean;
  notifySecurity?: boolean;
  hostName: string;
  hostPhone?: string;
}

export interface IValidateGuestPassDTO {
  code: string;
  propertyId: string;
  entryNotes?: string;
}

export interface IGuestPassValidationResult {
  valid: boolean;
  pass?: IGuestPass;
  reason?: string;
}

// ── Filter / Query ────────────────────────────────────────────────────────────

export interface IGuestPassFilters {
  status?: GuestPassStatus;
  propertyId?: string;
  timeWindow?: "next_hour" | "today" | "all";
  page?: number;
  limit?: number;
}

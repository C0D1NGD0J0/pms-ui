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

// Refs populated by the read endpoints (list, expected, validate, unacknowledged)
export interface IGuestPassPropertyRef {
  _id: string;
  pid: string;
  name: string;
  address?: { fullAddress?: string };
}

export interface IGuestPassUnitRef {
  _id: string;
  puid: string;
  unitNumber: string;
  floor?: number;
}

/** The pass creator — shown as the host. `fullname` comes from their profile. */
export interface IGuestPassHostRef {
  _id: string;
  uid: string;
  email?: string;
  fullname?: string | null;
}

export interface IGuestPass {
  _id: string;
  vpuid: string;
  cuid: string;
  code: string;

  // Property linkage — populated refs on read endpoints, ObjectId strings on create
  propertyId: string | IGuestPassPropertyRef;
  propertyUnitId?: string | IGuestPassUnitRef | null;

  // Visitor details
  visitorInfo: {
    name: string;
    phone?: string;
    email?: string;
  };
  purpose?: string;

  // Host information — hostInfo is set when staff issue a pass on a resident's behalf;
  // otherwise the creator is the host
  createdBy: string | IGuestPassHostRef;
  hostInfo?: {
    name?: string;
    phone?: string;
  };
  hostNotes?: string; // host's note for security, set at creation

  // Validity
  validUntil: string;
  expiryMinutes: number;
  minutesRemaining?: number;
  isExpired?: boolean;

  // Status
  status: GuestPassStatus;

  // Usage tracking
  usedAt?: string;
  validatedBy?: string;
  entryNotes?: string; // written by security when the code is validated

  // Delivery tracking
  sentVia: DeliveryMethod[];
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
  hostName: string;
  hostPhone?: string;
  hostNotes?: string;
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

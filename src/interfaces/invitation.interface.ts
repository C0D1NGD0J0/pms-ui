import { UserRole } from "./common.interface";

export type IUserRole = UserRole;

export interface IInvitationFormData {
  personalInfo: {
    firstName: string;
    lastName: string;
    phoneNumber?: string;
  };
  metadata?: {
    inviteMessage?: string;
    expectedStartDate?: Date;
    attachments?: Record<
      string,
      {
        name: string;
        size: number;
        type: string;
        url: string;
      } | null
    >;
  };
  inviteeEmail: string;
  role: IUserRole;
  settings?: {
    lang?: string;
    timeZone?: string;
  };
  employeeInfo?: {
    jobTitle?: string;
    department?: string;
    permissions?: string[];
    employeeId?: string;
    reportsTo?: string; // supervisor's user uid
    startDate?: Date;
  };
  vendorInfo?: {
    companyName?: string;
    businessType?: string;
    primaryService?: string;
    taxId?: string;
    registrationNumber?: string;
    yearsInBusiness?: number;
    servicesOffered?: Record<string, boolean>;
    serviceAreas?: {
      maxDistance: 10 | 15 | 25 | 50;
    };
    insuranceInfo?: {
      hasInsurance: boolean;
      provider?: string;
      policyNumber?: string;
      coverageAmount?: number;
      expirationDate?: Date;
      documentUrl?: string;
      documentName?: string;
    };
    contactPerson?: {
      name?: string;
      jobTitle?: string;
      email?: string;
      phone?: string;
      department?: string;
    };
  };
  // Owner invites: the unit they own and whether to start facility billing
  ownerInfo?: {
    enableFacilityBilling?: boolean;
    propertyId: string;
    unitId: string;
  };
  tenantInfo?: {
    employerInfo?: {
      companyName?: string;
      position?: string;
      monthlyIncome?: number;
      companyRef?: string;
      refContactEmail?: string;
    };
    emergencyContact?: {
      name?: string;
      phone?: string;
      relationship?: string;
      email?: string;
    };
    rentalReferences?: Array<{
      landlordName?: string;
      landlordEmail?: string;
      landlordContact?: string;
      durationMonths?: number;
      reasonForLeaving?: string;
      propertyAddress?: string;
    }>;
    propertyId?: string;
    unitId?: string;
  };
  status: "pending" | "accepted" | "expired" | "revoked" | "sent" | "draft";
}

export interface EmployeeInfo {
  permissions?: string[];
  department?: string;
  employeeId?: string;
  reportsTo?: string; // supervisor's user uid
  jobTitle?: string;
  startDate?: Date;
}

export interface VendorInfo {
  servicesOffered?: {
    applianceRepair?: boolean;
    carpentry?: boolean;
    cleaning?: boolean;
    electrical?: boolean;
    hvac?: boolean;
    landscaping?: boolean;
    maintenance?: boolean;
    other?: boolean;
    painting?: boolean;
    pestControl?: boolean;
    plumbing?: boolean;
    roofing?: boolean;
    security?: boolean;
  };
  address?: {
    city?: string;
    computedLocation: {
      coordinates: [number, number]; // [longitude, latitude]
      type: "Point";
    };
    country?: string;
    fullAddress: string;
    postCode?: string;
    state?: string;
    street?: string;
    streetNumber?: string;
    unitNumber?: string;
  };
  serviceAreas?: {
    baseLocation?: {
      address: string;
      coordinates: [number, number]; // [longitude, latitude]
    };
    maxDistance: 10 | 15 | 25 | 50; // km
  };
  insuranceInfo?: {
    coverageAmount?: number;
    expirationDate?: Date;
    policyNumber?: string;
    provider?: string;
  };
  contactPerson?: {
    department?: string;
    email?: string;
    jobTitle: string;
    name: string;
    phone?: string;
  };
  registrationNumber?: string;
  yearsInBusiness?: number;
  businessType?: string;
  companyName?: string;
  taxId?: string;
}

export interface IInvitationData {
  metadata?: {
    inviteMessage?: string;
    expectedStartDate?: Date;
    employeeInfo?: EmployeeInfo;
    vendorInfo?: VendorInfo;
  };
  personalInfo: {
    firstName: string;
    lastName: string;
    phoneNumber?: string;
  };
  status: "draft" | "pending" | "expired" | "accepted" | "revoked" | "sent";
  linkedVendorUid?: string; // present when this is a vendor team member invitation
  inviteeEmail: string;
  role: IUserRole;
}

export interface IInvitationDocument extends IInvitationData {
  acceptedBy?: Record<string, unknown>;
  revokedBy?: Record<string, unknown>;
  invitedBy: Record<string, unknown>;
  clientId: Record<string, unknown>;
  invitationToken: string;
  revokeReason?: string;
  inviteeEmail: string;
  acceptedAt?: Date;
  revokedAt?: Date;
  role: IUserRole;
  expiresAt: Date;
  iuid: string;
}
export interface IInvitationTableData {
  id: string;
  inviteeFullName: string;
  inviteeEmail: string;
  role: IUserRole;
  status: IInvitationData["status"];
  createdAt: Date;
  expiresAt: Date;
  jobTitle?: string;
  companyName?: string;
  iuid: string;
  metadata?: {
    inviteMessage?: string;
    expectedStartDate?: Date;
    remindersSent: number;
    lastReminderSent?: Date;
    emailFailedAt?: Date;
    employeeInfo?: IInvitationFormData["employeeInfo"];
  };
  personalInfo?: {
    firstName: string;
    lastName: string;
    phoneNumber?: string;
  };
  employeeInfo?: IInvitationFormData["employeeInfo"];
  vendorInfo?: IInvitationFormData["vendorInfo"];
  tenantInfo?: IInvitationFormData["tenantInfo"];
}

export interface IInvitationStats {
  byRole: Record<IUserRole, number>;
  accepted: number;
  expired: number;
  pending: number;
  revoked: number;
  total: number;
  sent: number;
}

// Deprecated: Use NestedQueryParams with FilterParams instead
// export interface IInvitationQuery
//   extends IFilterQuery<
//     "createdAt" | "inviteeEmail" | "status",
//     "draft" | "pending" | "accepted" | "expired" | "revoked" | "sent" | "all"
//   > {
//   role?: IUserRole;
// }

export interface IResendInvitationData {
  customMessage?: string;
  iuid: string;
}

export interface AccountSetupFormData {
  email: string;
  password: string;
  confirmPassword: string;
  phoneNumber?: string;
  location?: string;
  timeZone: string;
  token: string;
  lang: string;
  cuid: string;
  termsAccepted: boolean;
  newsletterOptIn: boolean;
  firstName?: string;
  lastName?: string;
  consentDate?: string;
}

export interface IInvitationAcceptResponse {
  accounts: Array<{ cuid: string; clientDisplayName: string }>;
  activeAccount: { cuid: string; clientDisplayName: string };
  msg: string;
  success: boolean;
}

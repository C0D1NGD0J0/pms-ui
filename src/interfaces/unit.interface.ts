import { z } from "zod";
import { unitsFormSchema, unitSchema } from "@validations/unit.validations";

export const UnitTypeEnum = {
  RESIDENTIAL: "residential",
  COMMERCIAL: "commercial",
  MIXED_USE: "mixed_use",
  STORAGE: "storage",
  OTHER: "other",
} as const;

export const UnitStatusEnum = {
  AVAILABLE: "available",
  OCCUPIED: "occupied",
  RESERVED: "reserved",
  MAINTENANCE: "maintenance",
  INACTIVE: "inactive",
} as const;

export type UnitType = (typeof UnitTypeEnum)[keyof typeof UnitTypeEnum];
export type UnitStatus = (typeof UnitStatusEnum)[keyof typeof UnitStatusEnum];
export type UnitFormValues = z.infer<typeof unitSchema>;
export type UnitsFormValues = z.infer<typeof unitsFormSchema>;
export type Currency = "USD" | "EUR" | "GBP" | "CAD";

export interface UnitTypeRule {
  requiredFields: string[];
  visibleFields: {
    specifications: string[];
    amenities: string[];
    utilities: string[];
    fees: string[];
  };
  helpText?: Record<string, string>;
}

export type UnitTypeRules = Record<UnitType, UnitTypeRule>;

export interface ITenant {
  uid: string;
  userId: string;
  personalInfo?: {
    firstName?: string;
    lastName?: string;
  };
}

export interface ILease {
  luid: string;
  leaseNumber?: string;
  status?: string;
  tenantId?: ITenant | string;
  fees?: {
    rentAmount: number;
    currency: string;
  };
  duration?: {
    startDate?: string;
    endDate?: string;
  };
}

export interface IUnit {
  id?: string;
  _id?: string;
  puid: string;
  // Public uid of the unit's manager
  managedByUid?: string | null;
  unitNumber: string;
  unitType: UnitType;
  status: UnitStatus;
  floor: number;
  isActive: boolean;
  currentLease?: string | ILease | null;
  specifications: {
    totalArea: number;
    bedrooms?: number;
    bathrooms?: number;
    maxOccupants?: number;
  };
  amenities: {
    airConditioning: boolean;
    heating: boolean;
    washerDryer: boolean;
    dishwasher: boolean;
    parking: boolean;
    storage: boolean;
    cableTV: boolean;
    internet: boolean;
  };
  utilities: {
    gas: boolean;
    trash: boolean;
    water: boolean;
    heating: boolean;
    centralAC: boolean;
  };
  fees: {
    currency: Currency;
    rentAmount: number;
    securityDeposit?: number;
  };
  totalArea: number;
  description?: string;
  approvalStatus?: UnitApprovalStatus;
  pendingChanges?: IUnitPendingChanges | null;
  // only returned to approvers and to the staff member who submitted the changes
  pendingChangesPreview?: IUnitPendingChangesPreview;
}

export type UnitApprovalStatus = "approved" | "pending" | "rejected";

export type IUnitPendingChanges = Partial<
  Pick<IUnit, "unitNumber" | "unitType" | "status" | "floor" | "isActive">
> & {
  fees?: Partial<IUnit["fees"]>;
  specifications?: Partial<IUnit["specifications"]>;
  managedBy?: string;
  updatedAt: string;
  updatedBy: string;
  displayName: string;
};

export interface IUnitPendingChangesPreview {
  // dot-notation paths, e.g. "fees.rentAmount"
  changes: Record<string, unknown>;
  updatedFields: string[];
  displayName?: string;
  updatedAt: string;
  updatedBy: string;
  summary: string;
}

export const defaultUnitValues: UnitFormValues = {
  unitNumber: "",
  unitType: UnitTypeEnum.RESIDENTIAL,
  status: UnitStatusEnum.AVAILABLE,
  floor: 1,
  isActive: true,
  specifications: {
    totalArea: 0,
    bedrooms: 0,
    bathrooms: 0,
    maxOccupants: 0,
  },
  amenities: {
    airConditioning: false,
    heating: false,
    washerDryer: false,
    dishwasher: false,
    parking: false,
    storage: false,
    cableTV: false,
    internet: false,
  },
  utilities: {
    gas: false,
    trash: false,
    water: false,
    heating: false,
    centralAC: false,
  },
  fees: {
    currency: "USD",
    rentAmount: 0,
    securityDeposit: 0,
  },
  puid: "",
  description: "",
};

import { z } from "zod";
import { csvUploadSchema } from "@validations/index";

// Define enums first
export enum PropertyTypesEnum {
  HOUSE = "house",
  CONDO = "condominium",
  APARTMENT = "apartment",
  TOWNHOUSE = "townhouse",
  COMMERCIAL = "commercial",
  INDUSTRIAL = "industrial",
  MIXED_PROPERTY = "mixed",
}

export enum PropertyStatusEnum {
  INACTIVE = "inactive",
  AVAILABLE = "available",
  UNDER_MAINTENANCE = "maintenance",
  UNDER_CONSTRUCTION = "construction",
}

export enum PropertyOccupancyStatusEnum {
  VACANT = "vacant",
  OCCUPIED = "occupied",
  PARTIALLY_OCCUPIED = "partially_occupied",
}

export enum VerificationStatusEnum {
  UNVERIFIED = "unverified",
  VERIFIED = "verified",
  REJECTED = "rejected",
}

export type VerificationStatus = "unverified" | "verified" | "rejected";

// MongoDB generated fields that should be excluded from form values
type MongoDbGeneratedFields =
  | "_id"
  | "__v"
  | "createdAt"
  | "updatedAt"
  | "createdBy"
  | "deletedAt"
  | "id";

// Define property interfaces
export interface IPropertyFees {
  currency: string;
  rentAmount: string;
  managementFees: string;
  securityDeposit: string;
}

export interface IPropertySpecifications {
  totalArea: number;
  lotSize: number;
  bedrooms: number;
  bathrooms: number;
  floors: number;
  garageSpaces: number;
  maxOccupants: number;
}

export interface IPropertyUtilities {
  water: boolean;
  gas: boolean;
  electricity: boolean;
  internet: boolean;
  cableTV: boolean;
  trash: boolean;
}

export interface IPropertyDescription {
  text: string;
  html: string;
}

export interface IPropertyInteriorAmenities {
  airConditioning: boolean;
  heating: boolean;
  washerDryer: boolean;
  dishwasher: boolean;
  fridge: boolean;
  furnished: boolean;
  storageSpace: boolean;
}

export type IPendingChanges = Partial<
  Omit<IPropertyDocument, "cuid" | "pid" | "id" | "_id">
> & {
  updatedAt: Date;
  updatedBy: string;
  displayName: string;
};

export interface IPropertyCommunityAmenities {
  swimmingPool: boolean;
  fitnessCenter: boolean;
  elevator: boolean;
  parking: boolean;
  securitySystem: boolean;
  laundryFacility: boolean;
  petFriendly: boolean;
  doorman: boolean;
}

export interface IPropertyAddress {
  street: string;
  city: string;
  state: string;
  country: string;
  postCode: string;
  fullAddress?: string;
  streetNumber: string;
  unitNumber?: string;
  coordinates?: number[];
}

export type OwnershipType = "company_owned" | "external_owner" | "self_owned";

export interface IPropertyOwner {
  type: OwnershipType;
  name?: string;
  email?: string;
  phone?: string;
  notes?: string;
}

export interface IPropertyAuthorization {
  isActive: boolean;
  expiresAt?: string | null;
  notes?: string;
}

export interface IPropertyNote {
  _id?: string;
  text: string;
  html: string;
  author: {
    uid: string;
    name: string;
  };
  createdAt: string;
  updatedAt?: string;
}

// Base property document interface (data only, no methods)
export interface IPropertyDocument {
  fees: IPropertyFees;
  specifications: IPropertySpecifications;
  utilities: IPropertyUtilities;
  description: IPropertyDescription;
  interiorAmenities: IPropertyInteriorAmenities;
  communityAmenities: IPropertyCommunityAmenities;
  address: IPropertyAddress;
  _id: string;
  name: string;
  cuid: string | undefined;
  propertyType: PropertyTypesEnum;
  operationalStatus: PropertyStatusEnum;
  managedBy: Record<string, unknown> | null | undefined;
  images: {
    filename: string;
    key: string;
    uploadedAt: string;
    uploadedBy: string;
    url: string;
    _id: string;
  }[];
  yearBuilt: number;
  occupancyStatus: PropertyOccupancyStatusEnum;
  maxAllowedUnits: number;
  createdBy: Record<string, unknown>;
  deletedAt: string | null;
  pid: string;
  documents: Record<string, unknown>[];
  notes?: IPropertyNote[];
  owner?: IPropertyOwner;
  authorization?: IPropertyAuthorization;
  __v: number;
  pendingChangesPreview?: Record<string, unknown>;
  pendingChanges?: IPendingChanges | null;
  createdAt: string;
  updatedAt: string;
  id: string;
  financialDetails: {
    purchasePrice: number;
    purchaseDate: string;
    marketValue: number;
    propertyTax: number;
    lastAssessmentDate: string;
  };
  unitInfo?: IUnitInfo;
  manager?: IPropertyManager | null;
  assignedStaff?: (string | { _id: string })[];
}

export interface IPropertyManager {
  fullName: string;
  email: string;
  phoneNumber?: string;
}

export interface IPropertyMetrics {
  rentAmount: number;
  annualRevenue: number;
  occupancyRate: number;
  monthlyNetIncome: number;
}

export type ClientPropertyResponse = {
  property: IPropertyDocument;
  hasLeaseHistory: boolean;
  unitInfo: IUnitInfo;
  metrics?: IPropertyMetrics;
  paymentHistory?: Record<string, unknown>[];
  maintenanceHistory?: Record<string, unknown>[];
  leaseHistory?: Record<string, unknown>[];
  inspectionHistory?: Record<string, unknown>[];
};

export type PropertyFormValues = Omit<
  IPropertyDocument,
  MongoDbGeneratedFields
> & {
  propertyType?: PropertyTypesEnum;
  operationalStatus?: PropertyStatusEnum;
  occupancyStatus?: PropertyOccupancyStatusEnum;
  images: Array<{
    filename: string;
    key: string;
    uploadedAt: string;
    uploadedBy: string;
    url: string;
  }>;
};

export type EditPropertyFormValues = PropertyFormValues & { cuid?: string };

export type CsvUploadValues = z.infer<typeof csvUploadSchema>;

export type StaticPropertyFormConfig = {
  propertyTypes: string[];
  propertyStatuses: string[];
  occupancyStatuses: string[];
  documentTypes: string[];
  currencies: { value: string; label: string }[];
  specifications: {
    [key: string]: {
      type: string;
      isRequired: boolean;
      min: number;
    };
  };
};

export type StaticUnitFormConfig = {
  unitTypes: { value: string; label: string }[];
  unitStatus: { value: string; label: string }[];
  currencies: { value: string; label: string }[];
  unitFeatures: { value: string; label: string }[];
  unitAmenities: { value: string; label: string }[];
  unitUtilities: { value: string; label: string }[];
  prefixOptions: { value: string; label: string; example: string }[];
};

export interface IPropertyFilterParams {
  operationalStatus: string;
  address: string;
  propertyType: string;
  occupancyStatus: string;
  minPrice: number | "";
  maxPrice: number | "";
  searchTerm: string;
  minArea: number | "";
  maxArea: number | "";
  minYear: number | "";
  maxYear: number | "";
}

export type PropertyTypeRules = Record<string, PropertyTypeRule>;
export interface PropertyTypeRule {
  minUnits: number;
  validateBedBath: boolean;
  isMultiUnit: boolean;
  defaultUnits: number;
  allowedUnitTypes?: string[];
  visibleFields: {
    // Core property fields
    core: string[];
    // Property specification fields
    specifications: string[];
    // Financial and fee fields
    financial: string[];
    // Amenity fields
    amenities: string[];
    // Document and media fields
    documents: string[];
    // Unit-level fields (managed per unit)
    unit: string[];
  };
  requiredFields: string[];
  helpText: Record<string, string>;
}

interface IUnitInfo {
  suggestedNextUnitNumber?: string;
  availableSpaces: number;
  lastUnitNumber?: string;
  unitStats: IUnitStats;
  currentUnits: number;
  canAddUnit: boolean;
  totalUnits: number;
  maxAllowedUnits: number;
}
interface IUnitStats {
  maintenance: number;
  available: number;
  occupied: number;
  reserved: number;
  inactive: number;
  vacant: number;
}

export const defaultPropertyValues: PropertyFormValues = {
  name: "Kensington Terrace",
  cuid: "",
  pid: "",
  managedBy: undefined,
  assignedStaff: [],
  operationalStatus: "available" as PropertyStatusEnum,
  yearBuilt: 2018,
  propertyType: "apartment" as PropertyTypesEnum,
  address: {
    fullAddress: "88 Kensington Avenue, Toronto, ON M5T 2K2",
    city: "Toronto",
    state: "ON",
    postCode: "M5T 2K2",
    country: "Canada",
    street: "Kensington Avenue",
    streetNumber: "88",
    unitNumber: "",
  },
  financialDetails: {
    purchasePrice: 0,
    purchaseDate: "",
    marketValue: 0,
    propertyTax: 0,
    lastAssessmentDate: "",
  },
  fees: {
    currency: "CAD",
    rentAmount: "0.00",
    managementFees: "0.00",
    securityDeposit: "0.00",
  },
  specifications: {
    totalArea: 32000,
    lotSize: 0,
    bedrooms: 0,
    bathrooms: 0,
    floors: 6,
    garageSpaces: 0,
    maxOccupants: 54,
  },
  utilities: {
    water: true,
    gas: true,
    electricity: true,
    internet: true,
    trash: true,
    cableTV: false,
  },
  description: {
    text: "Modern mid-rise in the heart of Kensington Market. Walking distance to Dundas and Spadina.",
    html: "",
  },
  occupancyStatus: "partially_occupied" as PropertyOccupancyStatusEnum,
  interiorAmenities: {
    airConditioning: true,
    heating: true,
    washerDryer: false,
    dishwasher: false,
    fridge: false,
    furnished: false,
    storageSpace: true,
  },
  communityAmenities: {
    swimmingPool: false,
    fitnessCenter: true,
    elevator: true,
    parking: true,
    securitySystem: true,
    petFriendly: false,
    laundryFacility: true,
    doorman: false,
  },
  maxAllowedUnits: 18,
  documents: [],
  images: [],
  owner: {
    type: "company_owned",
    name: "",
    email: "",
    phone: "",
    notes: "",
  },
  authorization: {
    isActive: true,
    expiresAt: "",
    notes: "",
  },
};

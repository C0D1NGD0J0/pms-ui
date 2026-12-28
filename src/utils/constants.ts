import { PropertyTypeRule } from "@interfaces/property.interface";
import type { FacilityWalletTarget } from "@interfaces/facility.interface";
import {
  NestedQueryParams,
  PaginationQuery,
  FilterOption,
} from "@interfaces/index";
import {
  UnitTypeRules,
  UnitTypeEnum,
  UnitTypeRule,
} from "@interfaces/unit.interface";
import {
  SigningMethodEnum,
  LeaseTypeEnum,
  UtilityEnum,
} from "@interfaces/lease.interface";

export const SIGNUP_ACCOUNT_TYPE_OPTIONS = [
  {
    value: "personal",
    label: "Personal",
    labelKey: "options.accountType.personal",
  },
  {
    value: "business",
    label: "Business",
    labelKey: "options.accountType.business",
  },
];

export const ACCOUNT_TYPES = {
  PERSONAL: "personal",
  CORPORATE: "business",
};

export const MAX_TOTAL_UNITS = 250;

// Unit Features Configuration
export const unitFeatures = [
  {
    value: "cooling",
    label: "Air Conditioning",
    labelKey: "options.unitFeatures.airConditioning",
    amenityKey: "airConditioning",
  },
  {
    value: "heating",
    label: "Heating",
    labelKey: "options.unitFeatures.heating",
    amenityKey: "heating",
  },
  {
    value: "washer-dryer",
    label: "Washer/Dryer",
    labelKey: "options.unitFeatures.washerDryer",
    amenityKey: "washerDryer",
  },
  {
    value: "dishwasher",
    label: "Dishwasher",
    labelKey: "options.unitFeatures.dishwasher",
    amenityKey: "dishwasher",
  },
  {
    value: "parking",
    label: "Parking",
    labelKey: "options.unitFeatures.parking",
    amenityKey: "parking",
  },
];

export type PropertyTypeRules = Record<string, PropertyTypeRule>;

const BASE_FIELDS = {
  core: [
    "name",
    "propertyType",
    "status",
    "managedBy",
    "yearBuilt",
    "address",
    "description",
    "occupancyStatus",
    "maxAllowedUnits",
  ],
  financial: [
    "purchasePrice",
    "purchaseDate",
    "marketValue",
    "propertyTax",
    "lastAssessmentDate",
    "rentAmount",
    "managementFees",
    "securityDeposit",
  ],
  documents: ["images", "documents"],
  baseSpecifications: ["totalArea", "floors"],
  residentialSpecifications: ["lotSize", "garageSpaces", "maxOccupants"],
  singleFamilySpecifications: ["bedrooms", "bathrooms"],
  allAmenities: ["utilities", "interiorAmenities", "communityAmenities"],
  basicAmenities: ["utilities"],
  commercialAmenities: ["utilities", "communityAmenities"],
  unitFields: {
    residential: ["bedrooms", "bathrooms", "unitSize"],
    commercial: ["unitSize"],
    mixed: ["bedrooms", "bathrooms", "unitSize"], // For mixed-use units
  },
  requiredBase: ["name", "address", "totalArea"],
};

const createRule = (overrides: Partial<PropertyTypeRule>): PropertyTypeRule => {
  const defaults: PropertyTypeRule = {
    minUnits: 1,
    validateBedBath: false,
    isMultiUnit: false,
    defaultUnits: 1,
    visibleFields: {
      core: BASE_FIELDS.core,
      specifications: [...BASE_FIELDS.baseSpecifications],
      financial: BASE_FIELDS.financial,
      amenities: BASE_FIELDS.basicAmenities,
      documents: BASE_FIELDS.documents,
      unit: [],
    },
    requiredFields: BASE_FIELDS.requiredBase,
    helpText: {},
  };

  const mergedVisibleFields = {
    core: overrides.visibleFields?.core || defaults.visibleFields.core,
    specifications:
      overrides.visibleFields?.specifications ||
      defaults.visibleFields.specifications,
    financial:
      overrides.visibleFields?.financial || defaults.visibleFields.financial,
    amenities:
      overrides.visibleFields?.amenities || defaults.visibleFields.amenities,
    documents:
      overrides.visibleFields?.documents || defaults.visibleFields.documents,
    unit: overrides.visibleFields?.unit || defaults.visibleFields.unit,
  };

  return {
    ...defaults,
    ...overrides,
    visibleFields: mergedVisibleFields,
    helpText: {
      ...defaults.helpText,
      ...overrides.helpText,
    },
  };
};

export const propertyTypeRules: PropertyTypeRules = {
  apartment: createRule({
    minUnits: 2,
    validateBedBath: false,
    isMultiUnit: true,
    defaultUnits: 4,
    allowedUnitTypes: ["residential", "storage"],
    visibleFields: {
      core: BASE_FIELDS.core,
      specifications: [
        ...BASE_FIELDS.baseSpecifications,
        ...BASE_FIELDS.residentialSpecifications,
      ],
      financial: BASE_FIELDS.financial,
      amenities: BASE_FIELDS.allAmenities,
      documents: BASE_FIELDS.documents,
      unit: BASE_FIELDS.unitFields.residential,
    },
    requiredFields: [...BASE_FIELDS.requiredBase, "maxAllowedUnits"],
    helpText: {
      name: "Name of the apartment building or complex",
      maxAllowedUnits:
        "Number of apartment units in the building you manage (typically 2+)",
      floors: "Total number of floors in the apartment building",
      totalArea: "Total area of the entire apartment building",
      address: "Full address of the apartment building",
    },
  }),

  condominium: createRule({
    minUnits: 4,
    defaultUnits: 4,
    isMultiUnit: true,
    validateBedBath: false,
    allowedUnitTypes: ["residential", "storage"],
    visibleFields: {
      core: BASE_FIELDS.core,
      specifications: [
        ...BASE_FIELDS.baseSpecifications,
        "maxOccupants",
        "garageSpaces",
      ],
      financial: BASE_FIELDS.financial,
      amenities: BASE_FIELDS.allAmenities,
      documents: BASE_FIELDS.documents,
      unit: BASE_FIELDS.unitFields.residential,
    },
    requiredFields: [...BASE_FIELDS.requiredBase, "maxAllowedUnits"],
    helpText: {
      name: "Name of the condominium building or complex",
      maxAllowedUnits:
        "For condominium buildings, each unit's details will be managed separately",
      address: "Full address of the condominium building",
    },
  }),

  commercial: createRule({
    minUnits: 3,
    validateBedBath: false,
    isMultiUnit: true,
    defaultUnits: 3,
    allowedUnitTypes: ["commercial", "storage"],
    visibleFields: {
      core: BASE_FIELDS.core,
      specifications: [
        ...BASE_FIELDS.baseSpecifications,
        ...BASE_FIELDS.residentialSpecifications,
      ],
      financial: BASE_FIELDS.financial,
      amenities: BASE_FIELDS.commercialAmenities,
      documents: BASE_FIELDS.documents,
      unit: BASE_FIELDS.unitFields.commercial,
    },
    requiredFields: [...BASE_FIELDS.requiredBase, "maxAllowedUnits"],
    helpText: {
      name: "Name of the commercial property or building",
      maxAllowedUnits:
        "For commercial properties, each unit's details will be managed separately",
      address: "Full address of the commercial property",
    },
  }),

  industrial: createRule({
    minUnits: 1,
    validateBedBath: false,
    isMultiUnit: true,
    defaultUnits: 2,
    allowedUnitTypes: ["commercial", "storage"],
    visibleFields: {
      core: BASE_FIELDS.core,
      specifications: [
        ...BASE_FIELDS.baseSpecifications,
        "lotSize",
        "garageSpaces",
      ],
      financial: BASE_FIELDS.financial,
      amenities: BASE_FIELDS.basicAmenities,
      documents: BASE_FIELDS.documents,
      unit: BASE_FIELDS.unitFields.commercial,
    },
    requiredFields: [...BASE_FIELDS.requiredBase, "maxAllowedUnits"],
    helpText: {
      name: "Name of the industrial property or facility",
      maxAllowedUnits:
        "For industrial properties, each unit's details will be managed separately",
      address: "Full address of the industrial property",
    },
  }),

  townhouse: createRule({
    minUnits: 1,
    validateBedBath: true,
    isMultiUnit: false,
    defaultUnits: 1,
    allowedUnitTypes: ["residential"],
    visibleFields: {
      core: BASE_FIELDS.core,
      specifications: [
        ...BASE_FIELDS.baseSpecifications,
        ...BASE_FIELDS.residentialSpecifications,
        ...BASE_FIELDS.singleFamilySpecifications,
      ],
      financial: BASE_FIELDS.financial,
      amenities: BASE_FIELDS.allAmenities,
      documents: BASE_FIELDS.documents,
      unit: [],
    },
    requiredFields: [
      ...BASE_FIELDS.requiredBase,
      ...BASE_FIELDS.singleFamilySpecifications,
    ],
    helpText: {
      name: "Name or address identifier for the townhouse",
      maxAllowedUnits:
        "Typically 1 for a single townhouse, increase if property contains multiple units",
      bedrooms: "Number of bedrooms in the entire townhouse",
      bathrooms: "Number of bathrooms in the entire townhouse",
      address: "Full address of the townhouse",
    },
  }),

  house: createRule({
    minUnits: 1,
    validateBedBath: true,
    isMultiUnit: false,
    defaultUnits: 1,
    allowedUnitTypes: ["residential"],
    visibleFields: {
      core: BASE_FIELDS.core,
      specifications: [
        ...BASE_FIELDS.baseSpecifications,
        ...BASE_FIELDS.residentialSpecifications,
        ...BASE_FIELDS.singleFamilySpecifications,
      ],
      financial: BASE_FIELDS.financial,
      amenities: BASE_FIELDS.allAmenities,
      documents: BASE_FIELDS.documents,
      unit: [],
    },
    requiredFields: [
      ...BASE_FIELDS.requiredBase,
      ...BASE_FIELDS.singleFamilySpecifications,
    ],
    helpText: {
      name: "Name or address identifier for the house",
      maxAllowedUnits: "For single-family homes, this is typically 1",
      bedrooms: "Number of bedrooms in the entire house",
      bathrooms: "Number of bathrooms in the entire house",
      address: "Full address of the house",
    },
  }),

  estate: createRule({
    minUnits: 2,
    validateBedBath: false,
    isMultiUnit: true,
    defaultUnits: 8,
    allowedUnitTypes: ["residential"],
    visibleFields: {
      core: BASE_FIELDS.core,
      specifications: [
        ...BASE_FIELDS.baseSpecifications,
        ...BASE_FIELDS.residentialSpecifications,
      ],
      financial: BASE_FIELDS.financial,
      amenities: BASE_FIELDS.allAmenities,
      documents: BASE_FIELDS.documents,
      unit: BASE_FIELDS.unitFields.residential,
    },
    requiredFields: [...BASE_FIELDS.requiredBase, "maxAllowedUnits"],
    helpText: {
      name: "Name of the residential estate or gated community",
      maxAllowedUnits:
        "Number of individual houses in the estate (typically 2+)",
      totalArea: "Total area of the entire estate including common areas",
      lotSize: "Total land size of the estate",
      address: "Main address or entrance of the estate",
      floors: "Number of floors in the estate buildings (if applicable)",
    },
  }),

  mixed: createRule({
    minUnits: 2,
    validateBedBath: false,
    isMultiUnit: true,
    defaultUnits: 6,
    allowedUnitTypes: ["residential", "commercial", "mixed_use", "storage"],
    visibleFields: {
      core: BASE_FIELDS.core,
      specifications: [
        ...BASE_FIELDS.baseSpecifications,
        ...BASE_FIELDS.residentialSpecifications,
      ],
      financial: BASE_FIELDS.financial,
      amenities: BASE_FIELDS.allAmenities,
      documents: BASE_FIELDS.documents,
      unit: BASE_FIELDS.unitFields.mixed,
    },
    requiredFields: [...BASE_FIELDS.requiredBase, "maxAllowedUnits"],
    helpText: {
      name: "Name of the mixed-use building or development",
      maxAllowedUnits:
        "Total number of residential and commercial units combined",
      totalArea: "Total area of the entire mixed-use building",
      floors: "Number of floors in the mixed-use building",
      address: "Full address of the mixed-use property",
      maxOccupants: "Maximum occupancy for the entire building",
    },
  }),
};

const createUnitRule = (overrides: Partial<UnitTypeRule>): UnitTypeRule => {
  const defaults: UnitTypeRule = {
    requiredFields: ["unitNumber", "unitType", "totalArea", "rentAmount"],
    visibleFields: {
      specifications: ["totalArea", "bedrooms", "bathrooms", "maxOccupants"],
      amenities: ["airConditioning", "washerDryer", "dishwasher", "parking"],
      utilities: ["gas", "trash", "water", "heating", "centralAC"],
      fees: ["rentAmount", "securityDeposit"],
    },
    helpText: {},
  };

  return {
    ...defaults,
    ...overrides,
    visibleFields: {
      specifications:
        overrides.visibleFields?.specifications ||
        defaults.visibleFields.specifications,
      amenities:
        overrides.visibleFields?.amenities || defaults.visibleFields.amenities,
      utilities:
        overrides.visibleFields?.utilities || defaults.visibleFields.utilities,
      fees: overrides.visibleFields?.fees || defaults.visibleFields.fees,
    },
    helpText: {
      ...defaults.helpText,
      ...overrides.helpText,
    },
  };
};

export const unitTypeRules: UnitTypeRules = {
  [UnitTypeEnum.RESIDENTIAL]: createUnitRule({
    requiredFields: [
      "unitNumber",
      "bedrooms",
      "unitType",
      "totalArea",
      "rentAmount",
    ],
    visibleFields: {
      specifications: ["totalArea", "bedrooms", "bathrooms", "maxOccupants"],
      amenities: [
        "airConditioning",
        "heating",
        "washerDryer",
        "dishwasher",
        "parking",
      ],
      utilities: ["gas", "trash", "water", "heating", "centralAC"],
      fees: ["rentAmount", "securityDeposit"],
    },
    helpText: {
      bathrooms: "Number of bathrooms in this residential unit",
      bedrooms: "Number of bedrooms in this unit",
      maxOccupants: "Maximum number of people allowed in this unit",
    },
  }),

  [UnitTypeEnum.COMMERCIAL]: createUnitRule({
    requiredFields: ["unitNumber", "unitType", "totalArea", "rentAmount"],
    visibleFields: {
      specifications: ["totalArea", "maxOccupants", "bedrooms"],
      amenities: ["airConditioning", "parking"],
      utilities: ["gas", "trash", "water", "heating", "centralAC"],
      fees: ["rentAmount", "securityDeposit"],
    },
    helpText: {
      totalArea: "Total floor area of this commercial space",
      maxOccupants: "Maximum occupancy for this commercial unit",
    },
  }),

  [UnitTypeEnum.MIXED_USE]: createUnitRule({
    requiredFields: ["unitNumber", "unitType", "totalArea", "rentAmount"],
    visibleFields: {
      specifications: ["totalArea", "bedrooms", "bathrooms", "maxOccupants"],
      amenities: ["airConditioning", "washerDryer", "dishwasher", "parking"],
      utilities: ["gas", "trash", "water", "heating", "centralAC"],
      fees: ["rentAmount", "securityDeposit"],
    },
    helpText: {
      bathrooms: "Number of bathrooms (if applicable for mixed-use)",
      bedrooms: "Number of bedrooms (if residential portion exists)",
    },
  }),

  [UnitTypeEnum.STORAGE]: createUnitRule({
    requiredFields: ["unitNumber", "unitType", "totalArea", "rentAmount"],
    visibleFields: {
      specifications: ["totalArea"],
      amenities: ["parking"],
      utilities: ["heating"],
      fees: ["rentAmount", "securityDeposit"],
    },
    helpText: {
      totalArea: "Total storage area in square feet",
      rentAmount: "Monthly rental fee for this storage unit",
    },
  }),

  [UnitTypeEnum.OTHER]: createUnitRule({
    requiredFields: [
      "unitNumber",
      "unitType",
      "totalArea",
      "rentAmount",
      "bedrooms",
    ],
    visibleFields: {
      specifications: ["totalArea", "maxOccupants", "bedrooms"],
      amenities: ["airConditioning", "parking"],
      utilities: ["gas", "trash", "water", "heating"],
      fees: ["rentAmount", "securityDeposit"],
    },
    helpText: {
      totalArea: "Total area of this unit",
    },
  }),
};

export const formFieldVisibilityMap = {
  house: [
    "totalArea",
    "lotSize",
    "bedrooms",
    "bathrooms",
    "floors",
    "garageSpaces",
    "maxOccupants",
  ],
  townhouse: [
    "totalArea",
    "lotSize",
    "bedrooms",
    "bathrooms",
    "floors",
    "garageSpaces",
    "maxOccupants",
  ],
  apartment: [
    "totalArea",
    "bedrooms",
    "bathrooms",
    "floors",
    "maxOccupants",
    "maxAllowedUnits",
  ],
  condominium: [
    "totalArea",
    "bedrooms",
    "bathrooms",
    "floors",
    "maxOccupants",
    "maxAllowedUnits",
  ],
  commercial: ["totalArea", "floors", "maxAllowedUnits", "maxOccupants"],
  industrial: ["totalArea", "loadingDocks", "ceilingHeight"],
};

export const PROPERTY_QUERY_KEYS = {
  getAllProperties: (
    cuid: string,
    pid: string,
    pagination: PaginationQuery
  ) => ["/getProperties", cuid, `page=${pagination.page}`, pid],
  getPropertyByPid: (cuid: string, pid: string) => ["/getProperty", cuid, pid],
  getPropertyCompliance: (cuid: string, pid: string) => [
    "/getPropertyCompliance",
    cuid,
    pid,
  ],
  getComplianceByState: (cuid: string, state: string) => [
    "/getComplianceByState",
    cuid,
    state,
  ],
  getPropertyUnits: (pid: string, cuid: string, params?: NestedQueryParams) => [
    "/getPropertyUnits",
    cuid,
    pid,
    `page=${params?.pagination?.page || 1}`,
  ],
  getPropertyUnitByPuid: (pid: string, cuid: string, puid: string) => [
    "/getPropertyUnit",
    cuid,
    pid,
    puid,
  ],
};
export const CLIENT_QUERY_KEYS = {
  getClientBycuid: (cuid: string) => ["/getClientDetails", cuid],
  getClientProperties: (cuid: string) => ["/getClientProperties", cuid],
};
export const LEASE_QUERY_KEYS = {
  previewLeaseHTMLFormat: (cuid: string, luid: string) => [
    "/previewLeaseHTMLFormat",
    cuid,
    luid,
  ],
  getLeaseableProperties: (cuid: string, fetchUnits: boolean) => [
    "/getLeaseableProperties",
    cuid,
    `fetchUnits=${fetchUnits}`,
  ],
  getLeasePreview: (cuid: string) => ["/getLeasePreview", cuid],
  getAvailableTenants: (cuid: string) => ["/getAvailableTenants", cuid],
  getFilteredLeases: (cuid: string, filters?: Record<string, any>) => [
    "/getFilteredLeases",
    cuid,
    filters,
  ],
  getLeaseStats: (cuid: string, filters?: Record<string, any>) => [
    "/getLeaseStats",
    cuid,
    filters,
  ],
  getLeaseByLuid: (cuid: string, luid: string) => [
    "/getLeaseByLuid",
    cuid,
    luid,
  ],
  getRenewalFormData: (cuid: string, luid: string) => [
    "/getRenewalFormData",
    cuid,
    luid,
  ],
  getExpiringLeases: (cuid: string, days: number) => [
    "/getExpiringLeases",
    cuid,
    days,
  ],
  getLeaseTemplates: (cuid: string) => ["/getLeaseTemplates", cuid],
  getPendingVacateRequests: (cuid: string) => [
    "/getPendingVacateRequests",
    cuid,
  ],
  getPendingRenewalRequests: (cuid: string) => [
    "/getPendingRenewalRequests",
    cuid,
  ],
  getLeasePayments: (cuid: string, luid: string) => [
    "lease-payments",
    cuid,
    luid,
  ],
  getLeaseOverduePayments: (cuid: string, luid: string) => [
    "lease-payments",
    cuid,
    luid,
    "overdue",
  ],
  getActiveOffboardings: (cuid: string) => ["/getActiveOffboardings", cuid],
  getOffboardingStatus: (cuid: string, luid: string) => [
    "/getOffboardingStatus",
    cuid,
    luid,
  ],
};
export const INVITE_QUERY_KEYS = {
  validateInviteToken: (cuid: string, token: string) => [
    "/validateInviteToken",
    cuid,
    token,
  ],
  getInviteByToken: (token: string) => ["/getInviteByToken", token],
  getInviteByCuid: (cuid: string) => ["/getInviteByCuid", cuid],
  getInvites: (cuid: string, pagination: unknown) => [
    "/getInvites",
    cuid,
    pagination,
  ],
};
export const USER_QUERY_KEYS = {
  getClientTenants: (cuid: string, pagination: PaginationQuery) => [
    `/users/${cuid}/filtered-tenants`,
    `page=${pagination.page}`,
  ],
  getClientTenant: (cuid: string, uid: string) => [
    `/users/${cuid}/tenants/${uid}/details`,
  ],
  getClientUsers: (cuid: string, pagination: PaginationQuery) => [
    `/users/${cuid}/filtered-users`,
    `page=${pagination.page}`,
  ],
  getUserProfile: (cuid: string, uid: string) => [
    `/users/${cuid}/profile`,
    uid,
  ],
  getUserStats: (cuid: string, filters: unknown) => [
    `/users/${cuid}/users/stats`,
    filters,
  ],
  getTenantStats: (cuid: string) => [`/users/${cuid}/stats`, cuid],
  getUserByUid: (cuid: string, uid: string) => [`/users/${cuid}/${uid}`, uid],
};
export const VENDOR_QUERY_KEYS = {
  getClientVendors: (cuid: string, pagination: unknown) => [
    `/vendors/${cuid}`,
    pagination,
  ],
  getVendorByUid: (cuid: string, vendorId: string) => [
    `/vendors/${cuid}/${vendorId}`,
    vendorId,
  ],
  getVendorTeamMembers: (cuid: string, vuid: string, pagination: unknown) => [
    `/vendors/${cuid}/${vuid}/team`,
    pagination,
  ],
  getAllClientVendors: (cuid: string) => [`/vendors/${cuid}`, cuid],
  getVendorStats: (cuid: string, filterParams?: unknown) => [
    `/vendors/${cuid}/stats`,
    filterParams,
  ],
  getVendorReviews: (cuid: string, vuid: string) => [
    `/vendors/${cuid}/${vuid}/reviews`,
  ],
};
export const CURRENT_USER_QUERY_KEY = ["currentUser"];

export const NOTIFICATION_SETTINGS_KEYS = {
  view: (cuid: string) => ["notification-settings", cuid],
};

export const PROFILE_COMPLETION_KEYS = {
  all: ["profile-completion"] as const,
  completion: (cuid: string) => ["profile-completion", cuid],
};

export const SUBSCRIPTION_QUERY_KEYS = {
  getSubscriptionPlans: () => ["/subscription_plans"],
  getPlanUsage: (cuid: string) => ["/planUsage", cuid],
  getClientDetails: (cuid: string) => ["/clientDetails", cuid],
  getSubscriptionUsage: (cuid: string) => ["/subscriptionUsage", cuid],
  getSMSQuota: (cuid: string) => ["/smsQuota", cuid],
  getSMSLogs: (cuid: string) => ["/smsLogs", cuid],
};

export const PAYMENT_QUERY_KEYS = {
  getPayments: (cuid: string, filters?: Record<string, any>) =>
    filters !== undefined
      ? [`/payments/${cuid}`, filters]
      : [`/payments/${cuid}`],
  getPaymentStats: (cuid: string) => [`/payments/${cuid}/stats`],
  getPaymentByPytuid: (cuid: string, pytuid: string) => [
    `/payments/${cuid}/${pytuid}`,
  ],
  getReceipt: (cuid: string, pytuid: string) => [
    `/payments/${cuid}/${pytuid}/receipt`,
  ],
  getTenantPaymentMethod: (cuid: string) => ["tenant-payment-method", cuid],
  getActiveLeases: (cuid: string) => [`/leases/${cuid}/active`],
  getActiveTenants: (cuid: string, pagination?: PaginationQuery) => [
    `/users/${cuid}/active-tenants`,
    pagination,
  ],
};

// Every facility key starts with ["facility", cuid], so one prefix refreshes them all
const facilityWalletId = (wallet: FacilityWalletTarget) =>
  "luid" in wallet ? `lease:${wallet.luid}` : `owner:${wallet.puid}`;

export const FACILITY_QUERY_KEYS = {
  all: (cuid: string) => ["facility", cuid],
  getClientSummary: (cuid: string) => ["facility", cuid, "summary"],
  getPropertySummary: (cuid: string, pid: string) => [
    "facility",
    cuid,
    "properties",
    pid,
    "summary",
  ],
  getChargeRounds: (cuid: string, pid: string) => [
    `/facility/${cuid}/properties/${pid}/charges`,
  ],
  getMeterSheet: (cuid: string, pid: string, itemKey: string) => [
    "facility",
    cuid,
    "properties",
    pid,
    "meters",
    itemKey,
  ],
  getWalletAccount: (
    cuid: string,
    wallet: FacilityWalletTarget,
    page?: number,
    limit?: number
  ) => [
    "facility",
    cuid,
    "wallets",
    facilityWalletId(wallet),
    "account",
    ...(page !== undefined ? [page, limit] : []),
  ],
  getWalletSummary: (cuid: string, wallet: FacilityWalletTarget) => [
    "facility",
    cuid,
    "wallets",
    facilityWalletId(wallet),
    "summary",
  ],
  getMyOwnedUnits: (cuid: string) => ["facility", cuid, "owners", "mine"],
  getUnitOwner: (cuid: string, puid: string) => [
    "facility",
    cuid,
    "units",
    puid,
    "owner",
  ],
};

export const SEARCH_QUERY_KEYS = {
  global: (cuid: string, q: string) => ["/search", cuid, q],
};

export const MAINTENANCE_QUERY_KEYS = {
  getRequests: (cuid: string, filters?: Record<string, unknown>) =>
    filters !== undefined
      ? [`/maintenance_requests/${cuid}`, filters]
      : [`/maintenance_requests/${cuid}`],
  getStats: (cuid: string) => [`/maintenance_requests/${cuid}/stats`],
  getRequest: (cuid: string, mruid: string) => [
    `/maintenance_requests/${cuid}/${mruid}`,
  ],
};

export const REPORT_QUERY_KEYS = {
  listReports: (cuid: string, page?: number) => [
    "/reports",
    cuid,
    ...(page !== undefined ? [page] : []),
  ],
  reportStatus: (cuid: string, reportId: string) => [
    "/report-status",
    cuid,
    reportId,
  ],
  schedule: (cuid: string) => ["/report-schedule", cuid],
};

export const COMMON_SORT_OPTIONS: FilterOption[] = [
  { label: "All", labelKey: "options.all", value: "" },
  { label: "Name", labelKey: "options.sort.name", value: "fullName" },
  { label: "Email", labelKey: "options.sort.email", value: "email" },
  {
    label: "Department",
    labelKey: "options.sort.department",
    value: "department",
  },
  { label: "Role", labelKey: "options.sort.role", value: "role" },
  {
    label: "Created Date",
    labelKey: "options.sort.createdDate",
    value: "createdAt",
  },
];

export const COMMON_DEPARTMENT_OPTIONS: FilterOption[] = [
  {
    label: "All Departments",
    labelKey: "options.departments.allDepartments",
    value: "",
  },
  {
    label: "Management",
    labelKey: "options.departments.management",
    value: "management",
  },
  {
    label: "Maintenance",
    labelKey: "options.departments.maintenance",
    value: "maintenance",
  },
  {
    label: "Operations",
    labelKey: "options.departments.operations",
    value: "operations",
  },
  {
    label: "Accounting",
    labelKey: "options.departments.accounting",
    value: "accounting",
  },
  {
    label: "Security",
    labelKey: "options.departments.security",
    value: "security",
  },
  { label: "Other", labelKey: "options.departments.other", value: "other" },
];

export const COMMON_STATUS_OPTIONS: FilterOption[] = [
  { label: "All Status", labelKey: "options.status.allStatus", value: "" },
  { label: "Active", labelKey: "common.status.active", value: "active" },
  { label: "Inactive", labelKey: "common.status.inactive", value: "inactive" },
];

export const ALL_ROLE_OPTIONS: FilterOption[] = [
  { label: "All Roles", labelKey: "options.roles.allRoles", value: "" },
  { label: "Admin", labelKey: "options.roles.admin", value: "admin" },
  { label: "Manager", labelKey: "options.roles.manager", value: "manager" },
  { label: "Staff", labelKey: "options.roles.staff", value: "staff" },
  { label: "Tenant", labelKey: "options.roles.tenant", value: "tenant" },
  { label: "Vendor", labelKey: "options.roles.vendor", value: "vendor" },
];

export const EMPLOYEE_ROLE_OPTIONS: FilterOption[] = [
  {
    label: "All Employee Roles",
    labelKey: "options.roles.allEmployeeRoles",
    value: "",
  },
  { label: "Manager", labelKey: "options.roles.manager", value: "manager" },
  { label: "Staff", labelKey: "options.roles.staff", value: "staff" },
];

export const TYPE_OPTIONS: FilterOption[] = [
  { label: "All Types", labelKey: "options.roles.allTypes", value: "" },
  { label: "Employee", labelKey: "options.roles.employee", value: "employee" },
  { label: "Tenant", labelKey: "options.roles.tenant", value: "tenant" },
  { label: "Vendor", labelKey: "options.roles.vendor", value: "vendor" },
];

export const VENDOR_SERVICE_OPTIONS = [
  { label: "HVAC", labelKey: "options.vendorServices.hvac", value: "hvac" },
  {
    label: "All Services",
    labelKey: "options.vendorServices.allServices",
    value: "all",
  },
  {
    label: "General",
    labelKey: "options.vendorServices.general",
    value: "general",
  },
  {
    label: "Plumbing",
    labelKey: "options.vendorServices.plumbing",
    value: "plumbing",
  },
  {
    label: "Electrical",
    labelKey: "options.vendorServices.electrical",
    value: "electrical",
  },
];

// Profile form dropdown options
export const PROFILE_THEME_OPTIONS = [
  { value: "light", label: "Light", labelKey: "profile.settings.themeLight" },
  { value: "dark", label: "Dark", labelKey: "profile.settings.themeDark" },
];

export const PROFILE_LOGIN_TYPE_OPTIONS = [
  {
    value: "password",
    label: "Password",
    labelKey: "profile.settings.loginPassword",
  },
  { value: "otp", label: "OTP", labelKey: "profile.settings.loginOTP" },
  {
    value: "passkey",
    label: "Passkey",
    labelKey: "profile.settings.loginPasskey",
  },
];

export const PROFILE_DATA_RETENTION_OPTIONS = [
  {
    value: "minimal",
    label: "Minimal (6 months)",
    labelKey: "options.dataRetention.minimal",
  },
  {
    value: "standard",
    label: "Standard (2 years)",
    labelKey: "options.dataRetention.standard",
  },
  {
    value: "extended",
    label: "Extended (5 years)",
    labelKey: "options.dataRetention.extended",
  },
];

export const PROFILE_LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "en-nig", label: "English (Nigeria)" },
];

export const PROFILE_TIMEZONE_OPTIONS = [
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "Eastern Time (ET)" },
  { value: "America/Chicago", label: "Central Time (CT)" },
  { value: "America/Denver", label: "Mountain Time (MT)" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT)" },
  { value: "Europe/London", label: "Greenwich Mean Time (GMT)" },
  { value: "Africa/Lagos", label: "West Africa Time (WAT)" },
  { value: "Europe/Paris", label: "Central European Time (CET)" },
  { value: "Asia/Tokyo", label: "Japan Standard Time (JST)" },
];

// ─── Status constant objects ──────────────────────────────────────────────────
// Use these instead of raw strings in comparisons and switch cases.

export const LEASE_STATUS = {
  DRAFT: "draft",
  DRAFT_RENEWAL: "draft_renewal",
  ACTIVE: "active",
  GRACE_PERIOD: "grace_period",
  PENDING_SIGNATURE: "pending_signature",
  READY_FOR_SIGNATURE: "ready_for_signature",
  TERMINATED: "terminated",
  EXPIRED: "expired",
  CANCELLED: "cancelled",
} as const;

export const PAYMENT_STATUS = {
  PENDING: "pending",
  PAID: "paid",
  OVERDUE: "overdue",
  FAILED: "failed",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
} as const;

// Plan limits use -1 to mean "no limit" (e.g. Enterprise properties, reports).
export const UNLIMITED_PLAN_LIMIT = -1;

export const SUBSCRIPTION_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  PAST_DUE: "past_due",
  PENDING_PAYMENT: "pending_payment",
  EXPIRED: "expired",
} as const;

export const SUBSCRIPTION_PLANS = {
  ESSENTIAL: "essential",
  GROWTH: "growth",
  PORTFOLIO: "portfolio",
  ENTERPRISE: "enterprise",
} as const;

export type SubscriptionPlan =
  (typeof SUBSCRIPTION_PLANS)[keyof typeof SUBSCRIPTION_PLANS];

export const VALID_PLAN_NAMES = Object.values(SUBSCRIPTION_PLANS);

export const BILLING_INTERVALS = {
  MONTHLY: "monthly",
  ANNUAL: "annual",
} as const;

export type BillingInterval =
  (typeof BILLING_INTERVALS)[keyof typeof BILLING_INTERVALS];

export const VALID_BILLING_INTERVALS = Object.values(BILLING_INTERVALS);

export const SUBSCRIPTION_UI = {
  REQUIRED_TITLE: "Subscription Required",
  REQUIRED_DESCRIPTION:
    "This feature requires an active subscription. Please reactivate your plan to continue.",
  INACTIVE_TITLE: "Subscription Inactive",
  INACTIVE_DESCRIPTION:
    "Your subscription is inactive. Some features are disabled. Reactivate your plan to restore full access.",
  MANAGE_BILLING_LABEL: "Manage Billing",
} as const;

export const UNIT_STATUS = {
  OCCUPIED: "occupied",
  AVAILABLE: "available",
  MAINTENANCE: "maintenance",
  RESERVED: "reserved",
  INACTIVE: "inactive",
} as const;

export const MAINTENANCE_STATUS = {
  PENDING: "pending",
  OPEN: "open",
  ASSIGNED: "assigned",
  IN_PROGRESS: "in_progress",
  AWAITING_INVOICE: "awaiting_invoice",
  PENDING_REVIEW: "pending_review",
  APPROVED: "approved",
  REJECTED: "rejected",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
} as const;

export const INVITATION_STATUS = {
  DRAFT: "draft",
  PENDING: "pending",
  ACCEPTED: "accepted",
  REVOKED: "revoked",
  EXPIRED: "expired",
} as const;

// How long an invitation link stays valid; matches the API (invitationDAO, resend extension)
export const INVITATION_VALIDITY_MS = 24 * 60 * 60 * 1000;

// ─── Role / permission constants ──────────────────────────────────────────────

export const ROLES = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  MANAGER: "manager",
  STAFF: "staff",
  TENANT: "tenant",
  // External unit owner billed for facility services (uses the tenant portal)
  OWNER: "owner",
  VENDOR: "vendor",
} as const;

export const SEAT_CONSUMING_ROLES: string[] = [
  ROLES.STAFF,
  ROLES.MANAGER,
  ROLES.ADMIN,
  ROLES.SUPER_ADMIN,
];

export const PERMISSION_MODULES = {
  PROPERTIES: "properties",
  TENANTS: "tenants",
  MAINTENANCE: "maintenance",
  REPORTS: "reports",
  BILLING: "billing",
  USERS: "users",
} as const;

// ─── UI mode / view-type constants ────────────────────────────────────────────

export const FORM_MODE = {
  CREATE: "create",
  EDIT: "edit",
} as const;

export const VIEW_TYPE = {
  LANDLORD: "landlord",
  TENANT: "tenant",
} as const;

export const TENANT_SELECTION_TYPE = {
  EXISTING: "existing",
  INVITE: "invite",
} as const;

// ─── Service-request / maintenance select options ─────────────────────────────

export const MAINTENANCE_CATEGORY_OPTIONS: FilterOption[] = [
  {
    value: "plumbing",
    label: "Plumbing",
    labelKey: "options.maintenance.plumbing",
  },
  {
    value: "electrical",
    label: "Electrical",
    labelKey: "options.maintenance.electrical",
  },
  { value: "hvac", label: "HVAC", labelKey: "options.maintenance.hvac" },
  {
    value: "appliance",
    label: "Appliance",
    labelKey: "options.maintenance.appliance",
  },
  {
    value: "structural",
    label: "Structural",
    labelKey: "options.maintenance.structural",
  },
  {
    value: "cosmetic",
    label: "Cosmetic",
    labelKey: "options.maintenance.cosmetic",
  },
  {
    value: "pest_control",
    label: "Pest Control",
    labelKey: "options.maintenance.pestControl",
  },
  {
    value: "landscaping",
    label: "Landscaping",
    labelKey: "options.maintenance.landscaping",
  },
  {
    value: "general",
    label: "General",
    labelKey: "options.maintenance.general",
  },
  { value: "other", label: "Other", labelKey: "options.maintenance.other" },
];

export const MAINTENANCE_PRIORITY_OPTIONS: FilterOption[] = [
  { value: "urgent", label: "Urgent", labelKey: "options.priority.urgent" },
  { value: "high", label: "High", labelKey: "options.priority.high" },
  { value: "medium", label: "Medium", labelKey: "options.priority.medium" },
  { value: "low", label: "Low", labelKey: "options.priority.low" },
];

// No explicit FilterOption[] — literal types must be preserved for MRAvailabilityWindow compatibility
export const MAINTENANCE_AVAILABILITY_OPTIONS = [
  {
    value: "morning",
    label: "Morning (8am–12pm)",
    labelKey: "options.availability.morning",
  },
  {
    value: "afternoon",
    label: "Afternoon (12pm–5pm)",
    labelKey: "options.availability.afternoon",
  },
  {
    value: "evening",
    label: "Evening (5pm–8pm)",
    labelKey: "options.availability.evening",
  },
  {
    value: "all_day",
    label: "All Day",
    labelKey: "options.availability.allDay",
  },
  {
    value: "weekdays_only",
    label: "Weekdays Only",
    labelKey: "options.availability.weekdaysOnly",
  },
  {
    value: "weekends_only",
    label: "Weekends Only",
    labelKey: "options.availability.weekendsOnly",
  },
];

export const MAINTENANCE_STATUS_OPTIONS: FilterOption[] = [
  { value: "", label: "All", labelKey: "options.all" },
  {
    value: MAINTENANCE_STATUS.PENDING,
    label: "Pending",
    labelKey: "common.status.pending",
  },
  {
    value: MAINTENANCE_STATUS.OPEN,
    label: "Open",
    labelKey: "options.status.open",
  },
  {
    value: MAINTENANCE_STATUS.ASSIGNED,
    label: "Assigned",
    labelKey: "options.status.assigned",
  },
  {
    value: MAINTENANCE_STATUS.IN_PROGRESS,
    label: "In Progress",
    labelKey: "options.status.inProgress",
  },
  {
    value: MAINTENANCE_STATUS.COMPLETED,
    label: "Completed",
    labelKey: "common.status.completed",
  },
  {
    value: MAINTENANCE_STATUS.CANCELLED,
    label: "Cancelled",
    labelKey: "common.status.cancelled",
  },
];

// Vendor portal sees a subset of statuses (post-assignment workflow only)
export const VENDOR_MAINTENANCE_STATUS_OPTIONS: FilterOption[] = [
  {
    value: MAINTENANCE_STATUS.ASSIGNED,
    label: "Assigned",
    labelKey: "options.status.assigned",
  },
  {
    value: MAINTENANCE_STATUS.IN_PROGRESS,
    label: "In Progress",
    labelKey: "options.status.inProgress",
  },
  {
    value: MAINTENANCE_STATUS.AWAITING_INVOICE,
    label: "Invoice Submitted",
    labelKey: "options.status.invoiceSubmitted",
  },
  {
    value: MAINTENANCE_STATUS.COMPLETED,
    label: "Completed",
    labelKey: "common.status.completed",
  },
  {
    value: MAINTENANCE_STATUS.CANCELLED,
    label: "Cancelled",
    labelKey: "common.status.cancelled",
  },
];

// ─── Payment select options ───────────────────────────────────────────────────

export const PAYMENT_STATUS_OPTIONS: FilterOption[] = [
  { value: "", label: "All", labelKey: "options.all" },
  {
    value: PAYMENT_STATUS.PENDING,
    label: "Pending",
    labelKey: "common.status.pending",
  },
  { value: PAYMENT_STATUS.PAID, label: "Paid", labelKey: "common.status.paid" },
  {
    value: PAYMENT_STATUS.OVERDUE,
    label: "Overdue",
    labelKey: "common.status.overdue",
  },
  {
    value: PAYMENT_STATUS.FAILED,
    label: "Failed",
    labelKey: "common.status.failed",
  },
  {
    value: PAYMENT_STATUS.CANCELLED,
    label: "Cancelled",
    labelKey: "common.status.cancelled",
  },
  {
    value: PAYMENT_STATUS.REFUNDED,
    label: "Refunded",
    labelKey: "options.status.refunded",
  },
];

// Currency labels are universal (ISO codes) — not translated
export const CURRENCY_OPTIONS: FilterOption[] = [
  { value: "USD", label: "USD - US Dollar" },
  { value: "CAD", label: "CAD - Canadian Dollar" },
  { value: "EUR", label: "EUR - Euro" },
  { value: "GBP", label: "GBP - British Pound" },
  { value: "NGN", label: "NGN - Nigerian Naira" },
  { value: "KES", label: "KES - Kenyan Shilling" },
  { value: "ZAR", label: "ZAR - South African Rand" },
  { value: "GHS", label: "GHS - Ghanaian Cedi" },
  { value: "AUD", label: "AUD - Australian Dollar" },
  { value: "JPY", label: "JPY - Japanese Yen" },
  { value: "INR", label: "INR - Indian Rupee" },
  { value: "AED", label: "AED - UAE Dirham" },
];

export const PAYMENT_METHOD_OPTIONS: FilterOption[] = [
  {
    value: "",
    label: "Select payment method",
    labelKey: "options.payment.selectMethod",
  },
  {
    value: "auto-debit",
    label: "Auto-Debit",
    labelKey: "options.payment.autoDebit",
  },
  { value: "cash", label: "Cash", labelKey: "options.payment.cash" },
  {
    value: "e-transfer",
    label: "E-Transfer",
    labelKey: "options.payment.eTransfer",
  },
  { value: "check", label: "Check", labelKey: "options.payment.check" },
  {
    value: "bank-transfer",
    label: "Bank Transfer / Wire",
    labelKey: "options.payment.bankTransfer",
  },
];

// Who pays the bank-transfer fee on auto-debit leases
export const PROCESSING_FEE_PAYER_OPTIONS: FilterOption[] = [
  {
    value: "landlord",
    label: "Landlord pays",
    labelKey: "options.payment.landlordPays",
  },
  {
    value: "tenant",
    label: "Tenant pays",
    labelKey: "options.payment.tenantPays",
  },
];

// How often rent is billed. Yearly leases are billed once, on the start-date anniversary.
export const RENT_FREQUENCY_OPTIONS: FilterOption[] = [
  { value: "monthly", label: "Monthly", labelKey: "options.payment.monthly" },
  { value: "annual", label: "Yearly", labelKey: "options.payment.yearly" },
];

export const LATE_FEE_TYPE_OPTIONS: FilterOption[] = [
  {
    value: "",
    label: "Select late fee type",
    labelKey: "options.payment.selectLateFeeType",
  },
  {
    value: "fixed",
    label: "Fixed Amount",
    labelKey: "options.payment.fixedAmount",
  },
  {
    value: "percentage",
    label: "Percentage",
    labelKey: "options.payment.percentage",
  },
];

// ─── Lease form select options ────────────────────────────────────────────────

export const LEASE_TYPE_OPTIONS: FilterOption[] = [
  {
    value: "",
    label: "Select lease type",
    labelKey: "options.lease.selectType",
  },
  {
    value: LeaseTypeEnum.FIXED_TERM,
    label: "Fixed Term",
    labelKey: "options.lease.fixedTerm",
  },
  {
    value: LeaseTypeEnum.MONTH_TO_MONTH,
    label: "Month to Month",
    labelKey: "options.lease.monthToMonth",
  },
];

export const SIGNING_METHOD_OPTIONS: FilterOption[] = [
  {
    value: "",
    label: "Select signing method",
    labelKey: "options.lease.selectSigning",
  },
  {
    value: SigningMethodEnum.ELECTRONIC,
    label: "Electronic Signature",
    labelKey: "options.lease.electronic",
  },
  {
    value: SigningMethodEnum.MANUAL,
    label: "Manual Signature (Print & Sign)",
    labelKey: "options.lease.manual",
  },
  {
    value: SigningMethodEnum.PENDING,
    label: "Decide Later",
    labelKey: "options.lease.decideLater",
  },
];

export const UTILITY_OPTIONS = [
  {
    value: UtilityEnum.WATER,
    label: "Water",
    labelKey: "options.utilities.water",
  },
  { value: UtilityEnum.GAS, label: "Gas", labelKey: "options.utilities.gas" },
  {
    value: UtilityEnum.ELECTRICITY,
    label: "Electricity",
    labelKey: "options.utilities.electricity",
  },
  {
    value: UtilityEnum.INTERNET,
    label: "Internet",
    labelKey: "options.utilities.internet",
  },
  {
    value: UtilityEnum.CABLE,
    label: "Cable",
    labelKey: "options.utilities.cable",
  },
  {
    value: UtilityEnum.TRASH,
    label: "Trash",
    labelKey: "options.utilities.trash",
  },
  {
    value: UtilityEnum.SEWER,
    label: "Sewer",
    labelKey: "options.utilities.sewer",
  },
  {
    value: UtilityEnum.HEATING,
    label: "Heating",
    labelKey: "options.utilities.heating",
  },
  {
    value: UtilityEnum.COOLING,
    label: "Cooling",
    labelKey: "options.utilities.cooling",
  },
];

export const TENANT_SELECTION_OPTIONS: FilterOption[] = [
  {
    value: TENANT_SELECTION_TYPE.EXISTING,
    label: "Select Existing Tenant",
    labelKey: "options.lease.selectExisting",
  },
  {
    value: TENANT_SELECTION_TYPE.INVITE,
    label: "Invite New Tenant",
    labelKey: "options.lease.inviteNew",
  },
];

export const LEASE_FILTER_OPTIONS: FilterOption[] = [
  { value: "", label: "All Leases", labelKey: "options.status.allLeases" },
  {
    value: LEASE_STATUS.ACTIVE,
    label: "Active",
    labelKey: "common.status.active",
  },
  {
    value: LEASE_STATUS.DRAFT,
    label: "Draft",
    labelKey: "common.status.draft",
  },
  {
    value: LEASE_STATUS.PENDING_SIGNATURE,
    label: "Pending Signature",
    labelKey: "options.status.pendingSignature",
  },
  {
    value: LEASE_STATUS.EXPIRED,
    label: "Expired",
    labelKey: "common.status.expired",
  },
  {
    value: LEASE_STATUS.TERMINATED,
    label: "Terminated",
    labelKey: "options.status.terminated",
  },
];

export const LEASE_SORT_OPTIONS: FilterOption[] = [
  { value: "", label: "All", labelKey: "options.all" },
  { value: "status", label: "Status", labelKey: "options.sort.status" },
  {
    value: "fees.rentAmount",
    label: "Monthly Rent",
    labelKey: "options.sort.monthlyRent",
  },
  {
    value: "createdAt",
    label: "Date Created",
    labelKey: "options.sort.dateCreated",
  },
];

// ─── Property select options ──────────────────────────────────────────────────

export const OWNER_TYPE_OPTIONS: FilterOption[] = [
  {
    value: "company_owned",
    label: "Company Owned",
    labelKey: "options.property.companyOwned",
  },
  {
    value: "external_owner",
    label: "External Owner",
    labelKey: "options.property.externalOwner",
  },
  {
    value: "self_owned",
    label: "Self Owned",
    labelKey: "options.property.selfOwned",
  },
];

export const PROPERTY_SORT_OPTIONS: FilterOption[] = [
  { value: "", label: "All", labelKey: "options.all" },
  { value: "status", label: "Status", labelKey: "options.sort.status" },
  {
    value: "name",
    label: "Property Name",
    labelKey: "options.sort.propertyName",
  },
  {
    value: "createdAt",
    label: "Date Added",
    labelKey: "options.sort.dateAdded",
  },
];

export const PROPERTY_MANAGER_ROLE_OPTIONS: FilterOption[] = [
  { value: "all", label: "All", labelKey: "options.all" },
  { value: ROLES.ADMIN, label: "Admin", labelKey: "options.roles.admin" },
  { value: ROLES.MANAGER, label: "Manager", labelKey: "options.roles.manager" },
  { value: ROLES.STAFF, label: "Staff", labelKey: "options.roles.staff" },
];

export const PROPERTY_MANAGER_DEPARTMENT_OPTIONS: FilterOption[] = [
  { value: "", label: "All", labelKey: "options.all" },
  {
    value: "maintenance",
    label: "Maintenance",
    labelKey: "options.departments.maintenance",
  },
  {
    value: "operations",
    label: "Operations",
    labelKey: "options.departments.operations",
  },
  {
    value: "accounting",
    label: "Accounting",
    labelKey: "options.departments.accounting",
  },
  {
    value: "management",
    label: "Management",
    labelKey: "options.departments.management",
  },
];

// ─── User / staff select options ──────────────────────────────────────────────

// Department options for forms (includes empty placeholder)
export const DEPARTMENT_FORM_OPTIONS: FilterOption[] = [
  {
    value: "",
    label: "Select department",
    labelKey: "options.departments.selectDepartment",
  },
  {
    value: "management",
    label: "Management",
    labelKey: "options.departments.management",
  },
  {
    value: "maintenance",
    label: "Maintenance",
    labelKey: "options.departments.maintenance",
  },
  {
    value: "operations",
    label: "Operations",
    labelKey: "options.departments.operations",
  },
  {
    value: "accounting",
    label: "Accounting",
    labelKey: "options.departments.accounting",
  },
  {
    value: "security",
    label: "Security",
    labelKey: "options.departments.security",
  },
];

// Employee role options for forms (staff / manager / conditionally admin)
export const EMPLOYEE_FORM_ROLE_OPTIONS: FilterOption[] = [
  {
    value: ROLES.STAFF,
    label: "Staff — Read-only, department-scoped",
    labelKey: "options.roles.staffDescription",
  },
  {
    value: ROLES.MANAGER,
    label: "Manager — Full operations access",
    labelKey: "options.roles.managerDescription",
  },
  {
    value: ROLES.ADMIN,
    label: "Admin — Full system access",
    labelKey: "options.roles.adminDescription",
  },
];

// ─── Vendor select options ────────────────────────────────────────────────────

// Legal entity type (LLC / Corp / etc.)
export const LEGAL_BUSINESS_TYPE_OPTIONS: FilterOption[] = [
  {
    value: "",
    label: "Select business type",
    labelKey: "options.businessTypes.selectType",
  },
  { value: "llc", label: "LLC", labelKey: "options.businessTypes.llc" },
  {
    value: "corporation",
    label: "Corporation",
    labelKey: "options.businessTypes.corporation",
  },
  {
    value: "partnership",
    label: "Partnership",
    labelKey: "options.businessTypes.partnership",
  },
  {
    value: "sole-proprietorship",
    label: "Sole Proprietorship",
    labelKey: "options.businessTypes.soleProprietorship",
  },
  { value: "other", label: "Other", labelKey: "options.businessTypes.other" },
];

// Vendor primary trade/service for invitation form
export const VENDOR_PRIMARY_SERVICE_OPTIONS: FilterOption[] = [
  {
    value: "",
    label: "Select primary service",
    labelKey: "options.vendorServices.selectService",
  },
  {
    value: "applianceRepair",
    label: "Appliance Repair",
    labelKey: "options.vendorServices.applianceRepair",
  },
  {
    value: "carpentry",
    label: "Carpentry",
    labelKey: "options.vendorServices.carpentry",
  },
  {
    value: "cleaning",
    label: "Cleaning",
    labelKey: "options.vendorServices.cleaning",
  },
  {
    value: "electrical",
    label: "Electrical",
    labelKey: "options.vendorServices.electrical",
  },
  { value: "hvac", label: "HVAC", labelKey: "options.vendorServices.hvac" },
  {
    value: "landscaping",
    label: "Landscaping",
    labelKey: "options.vendorServices.landscaping",
  },
  {
    value: "maintenance",
    label: "General Maintenance",
    labelKey: "options.vendorServices.generalMaintenance",
  },
  {
    value: "painting",
    label: "Painting",
    labelKey: "options.vendorServices.painting",
  },
  {
    value: "pestControl",
    label: "Pest Control",
    labelKey: "options.vendorServices.pestControl",
  },
  {
    value: "plumbing",
    label: "Plumbing",
    labelKey: "options.vendorServices.plumbing",
  },
  {
    value: "roofing",
    label: "Roofing",
    labelKey: "options.vendorServices.roofing",
  },
  {
    value: "security",
    label: "Security",
    labelKey: "options.vendorServices.security",
  },
  { value: "other", label: "Other", labelKey: "options.vendorServices.other" },
];

export const MAX_DISTANCE_OPTIONS = [
  { value: 10, label: "Up to 10 km", labelKey: "options.distance.upTo10" },
  { value: 15, label: "Up to 15 km", labelKey: "options.distance.upTo15" },
  { value: 25, label: "Up to 25 km", labelKey: "options.distance.upTo25" },
  { value: 50, label: "Up to 50 km", labelKey: "options.distance.upTo50" },
];

// ─── Notification select options ──────────────────────────────────────────────

export const NOTIFICATION_FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "All", labelKey: "options.all" },
  {
    value: "unread",
    label: "Unread",
    labelKey: "options.notifications.unread",
  },
  {
    value: "maintenance",
    label: "Maintenance",
    labelKey: "options.notifications.maintenance",
  },
  {
    value: "payment",
    label: "Payments",
    labelKey: "options.notifications.payments",
  },
  { value: "alert", label: "Alerts", labelKey: "options.notifications.alerts" },
  {
    value: "message",
    label: "Messages",
    labelKey: "options.notifications.messages",
  },
];

// ─── Service-request file / media limits ─────────────────────────────────────

export const SERVICE_REQUEST_LIMITS = {
  MAX_IMAGES: 8,
  MAX_IMAGE_SIZE_MB: 15,
  MAX_VIDEO_SIZE_MB: 150,
} as const;

// ─── Shared validation patterns ───────────────────────────────────────────────

export const CURRENCY_INPUT_REGEX = /^\d*\.?\d{0,2}$/;

// Where "Contact sales" on upgrade prompts goes until there is a contact page
export const SALES_EMAIL = "support@propertydesk.com";

// Kept out of @components/Charts so using a colour does not load recharts
const DEFAULT_COLORS = {
  primary: "hsl(194, 66%, 24%)",
  secondary: "hsl(39, 73%, 49%)",
  warning: "hsl(37, 100%, 67%)",
  danger: "hsl(0, 100%, 50%)",
  success: "hsl(130, 100%, 37%)",
  muted: "hsl(213, 14%, 56%)",
};

export const DEFAULT_COLOR_ARRAY = [
  DEFAULT_COLORS.primary,
  DEFAULT_COLORS.secondary,
  DEFAULT_COLORS.success,
  DEFAULT_COLORS.warning,
  DEFAULT_COLORS.danger,
  DEFAULT_COLORS.muted,
];

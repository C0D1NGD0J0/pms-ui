import { useForm } from "@mantine/form";
import { getFormIssues } from "@utils/formIssues";
import { IUserRole } from "@interfaces/invitation.interface";
import { shouldUseDefaultData } from "@test-data/properties";
import { useCallback, useEffect, useState, useMemo, useRef } from "react";
import { useUnsavedChangesWarning } from "@hooks/useUnsavedChangesWarning";
import {
  sanitizeInvitationFormData,
  getAdminReportsToError,
  InvitationFormValues,
  invitationSchema,
} from "@validations/invitation.validations";

const defaultInvitationValues: InvitationFormValues = {
  personalInfo: {
    firstName: "",
    lastName: "",
    phoneNumber: "",
  },
  inviteeEmail: "",
  role: "staff",
  metadata: {
    inviteMessage: "",
  },
  employeeInfo: {
    jobTitle: "",
    department: "",
    permissions: [],
    employeeId: "",
    reportsTo: "",
    startDate: undefined,
  },
  vendorInfo: {
    companyName: "",
    businessType: "",
    taxId: "",
    registrationNumber: "",
    yearsInBusiness: undefined,
    servicesOffered: {},
    serviceAreas: {
      maxDistance: 10,
    },
    insuranceInfo: {
      hasInsurance: false,
      provider: "",
      policyNumber: "",
      coverageAmount: undefined,
      expirationDate: undefined,
      documentUrl: "",
      documentName: "",
    },
    contactPerson: {
      name: "",
      jobTitle: "",
      email: "",
      phone: "",
      department: "",
    },
  },
  tenantInfo: {
    employerInfo: {
      companyName: "",
      position: "",
      monthlyIncome: undefined,
      companyRef: "",
      refContactEmail: "",
    },
    emergencyContact: {
      name: "",
      phone: "",
      relationship: "",
      email: "",
    },
    rentalReferences: [],
  },
  ownerInfo: {
    propertyId: "",
    unitId: "",
    enableFacilityBilling: true,
  },
  status: "pending",
};

export type InvitationFormBaseProps = {
  initialValues?: InvitationFormValues;
  /** The account has a super-admin, so an admin invitation must pick one as supervisor. */
  hasSuperAdmin?: boolean;
};

export function useInvitationFormBase({
  initialValues = defaultInvitationValues,
  hasSuperAdmin = false,
}: InvitationFormBaseProps = {}) {
  const [activeTab, setActiveTab] = useState("role");
  const [selectedRole, setSelectedRole] = useState<IUserRole | null>(null);
  const [messageCount, setMessageCount] = useState(0);
  const [showInviteMessage, setShowInviteMessage] = useState(false);

  // Read through a ref: the super-admin list loads after the form is created
  const hasSuperAdminRef = useRef(hasSuperAdmin);
  hasSuperAdminRef.current = hasSuperAdmin;

  const customValidation = useCallback((values: InvitationFormValues) => {
    try {
      const sanitizedData = sanitizeInvitationFormData(
        JSON.parse(JSON.stringify(values))
      );
      const result = invitationSchema.safeParse(sanitizedData);
      const errors: Record<string, string> = {};

      if (!result.success) {
        result.error.issues.forEach((issue) => {
          const path = issue.path.join(".");
          errors[path] = issue.message;
        });
      }

      const adminReportsToError = getAdminReportsToError(
        sanitizedData,
        hasSuperAdminRef.current
      );
      if (adminReportsToError) {
        errors["employeeInfo.reportsTo"] = adminReportsToError;
      }

      return errors;
    } catch (error) {
      console.error("Validation error:", error);
      return { _form: "Validation failed" };
    }
  }, []);

  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const invitationForm = useForm<InvitationFormValues>({
    initialValues,
    validateInputOnBlur: true,
    validate: customValidation,
  });

  useUnsavedChangesWarning(invitationForm.isDirty());

  const getTabFields = useCallback(() => {
    const baseFields = [
      "personalInfo.firstName",
      "personalInfo.lastName",
      "personalInfo.phoneNumber",
      "inviteeEmail",
    ];

    const vendorFields = [
      ...baseFields,
      "vendorInfo.companyName",
      "vendorInfo.businessType",
      "vendorInfo.taxId",
      "vendorInfo.registrationNumber",
      "vendorInfo.yearsInBusiness",
      "vendorInfo.serviceAreas.maxDistance",
      "vendorInfo.insuranceInfo.hasInsurance",
      "vendorInfo.insuranceInfo.provider",
      "vendorInfo.insuranceInfo.policyNumber",
      "vendorInfo.insuranceInfo.coverageAmount",
      "vendorInfo.insuranceInfo.expirationDate",
      "vendorInfo.contactPerson.name",
      "vendorInfo.contactPerson.jobTitle",
      "vendorInfo.contactPerson.email",
      "vendorInfo.contactPerson.phone",
      "vendorInfo.contactPerson.department",
    ];

    const staffFields = [
      ...baseFields,
      "employeeInfo.jobTitle",
      "employeeInfo.department",
      "employeeInfo.employeeId",
      "employeeInfo.reportsTo",
      "employeeInfo.startDate",
    ];

    const tenantFields = [
      ...baseFields,
      "tenantInfo.propertyId",
      "tenantInfo.unitId",
      "tenantInfo.employerInfo.companyName",
      "tenantInfo.employerInfo.position",
      "tenantInfo.employerInfo.monthlyIncome",
      "tenantInfo.employerInfo.companyRef",
      "tenantInfo.employerInfo.refContactEmail",
      "tenantInfo.emergencyContact.name",
      "tenantInfo.emergencyContact.phone",
      "tenantInfo.emergencyContact.relationship",
      "tenantInfo.emergencyContact.email",
      "tenantInfo.rentalReferences",
    ];

    const ownerFields = [
      ...baseFields,
      "ownerInfo.propertyId",
      "ownerInfo.unitId",
      "ownerInfo.enableFacilityBilling",
    ];

    let detailsFields = baseFields;
    if (selectedRole === "vendor") {
      detailsFields = vendorFields;
    } else if (selectedRole === "tenant") {
      detailsFields = tenantFields;
    } else if (selectedRole === "owner") {
      detailsFields = ownerFields;
    } else if (
      selectedRole === "manager" ||
      selectedRole === "staff" ||
      selectedRole === "admin"
    ) {
      detailsFields = staffFields;
    }

    return {
      role: ["role", "metadata.inviteMessage"],
      details: detailsFields,
      review: [
        "personalInfo.firstName",
        "personalInfo.lastName",
        "inviteeEmail",
        "role",
      ],
    };
  }, [selectedRole]);

  const tabFields = useMemo(() => getTabFields(), [getTabFields]);

  const hasTabErrors = useCallback(
    (tabId: string): boolean => {
      const relevantFields = tabFields[tabId as keyof typeof tabFields] || [];
      return relevantFields.some((field) => {
        if (field.includes(".")) {
          const parts = field.split(".");
          let current: Record<string, unknown> =
            invitationForm.errors as Record<string, unknown>;
          for (const part of parts) {
            if (current && typeof current === "object" && part in current) {
              current = current[part] as Record<string, unknown>;
            } else {
              return false;
            }
          }
          return !!current;
        }
        return !!(invitationForm.errors as Record<string, unknown>)[field];
      });
    },
    [invitationForm.errors, tabFields]
  );

  const handleTabChange = useCallback((tab: string) => {
    setActiveTab(tab);
  }, []);

  // Run cross-tab validation when values actually change so error indicators
  // on non-active tabs stay current. We compare serialized content to avoid
  // re-triggering when Mantine creates a new values reference after setting
  // errors (which would otherwise cause an infinite loop).
  const prevValuesJsonRef = useRef("");
  useEffect(() => {
    const json = JSON.stringify(invitationForm.values);
    if (json === prevValuesJsonRef.current) return;
    prevValuesJsonRef.current = json;
    if (hasAttemptedSubmit) {
      invitationForm.validate();
    }
  }, [hasAttemptedSubmit, invitationForm.values]);

  const handleRoleSelect = useCallback(
    (role: IUserRole) => {
      if (role === "super-admin") {
        console.warn("Super-admin role cannot be set from frontend");
        return;
      }

      setSelectedRole(role);
      invitationForm.setFieldValue("role", role);

      // Clear other role-specific data
      if (role === "vendor") {
        invitationForm.setFieldValue(
          "employeeInfo",
          defaultInvitationValues.employeeInfo
        );
        invitationForm.setFieldValue(
          "tenantInfo",
          defaultInvitationValues.tenantInfo
        );
      } else if (role === "tenant") {
        invitationForm.setFieldValue(
          "vendorInfo",
          defaultInvitationValues.vendorInfo
        );
        invitationForm.setFieldValue(
          "employeeInfo",
          defaultInvitationValues.employeeInfo
        );
      } else if (role === "owner") {
        invitationForm.setFieldValue(
          "vendorInfo",
          defaultInvitationValues.vendorInfo
        );
        invitationForm.setFieldValue(
          "employeeInfo",
          defaultInvitationValues.employeeInfo
        );
        invitationForm.setFieldValue(
          "tenantInfo",
          defaultInvitationValues.tenantInfo
        );
      } else {
        // Staff roles (manager, staff)
        invitationForm.setFieldValue(
          "vendorInfo",
          defaultInvitationValues.vendorInfo
        );
        invitationForm.setFieldValue(
          "tenantInfo",
          defaultInvitationValues.tenantInfo
        );
        // Managers and staff pick from different supervisor lists
        invitationForm.setFieldValue("employeeInfo.reportsTo", "");
        // Clear department when switching to manager (managers don't need one)
        if (role === "manager") {
          invitationForm.setFieldValue("employeeInfo.department", "");
          invitationForm.setFieldValue("employeeInfo.permissions", []);
        }
      }
    },
    [invitationForm]
  );

  const handleDepartmentSelect = useCallback(
    (dept: string) => {
      invitationForm.setFieldValue("employeeInfo.department", dept);
    },
    [invitationForm]
  );

  const selectedDepartment =
    (
      invitationForm.values as {
        employeeInfo?: { department?: string };
      }
    ).employeeInfo?.department || "";

  const handleMessageCountChange = useCallback((count: number) => {
    setMessageCount(count);
  }, []);

  const handleShowInviteMessageToggle = useCallback(
    (show: boolean) => {
      setShowInviteMessage(show);
      if (!show) {
        invitationForm.setFieldValue("metadata.inviteMessage", "");
        setMessageCount(0);
      }
    },
    [invitationForm]
  );

  const resetForm = useCallback(() => {
    invitationForm.reset();
    setSelectedRole(null);
    setActiveTab("role");
    setMessageCount(0);
    setShowInviteMessage(false);
  }, [invitationForm]);

  const validateAll = useCallback(() => {
    setHasAttemptedSubmit(true);
    const errors = invitationForm.validate();
    return !errors.hasErrors;
  }, [invitationForm]);

  const isTabVisible = useCallback(
    (tabId: string): boolean => {
      switch (tabId) {
        case "role":
          return true;
        case "details":
          return !!selectedRole;
        case "review":
          return true;
        default:
          return false;
      }
    },
    [selectedRole]
  );

  const getTabLabel = useCallback(
    (tabId: string): string => {
      switch (tabId) {
        case "role":
          return "Role Selection";
        case "details":
          if (selectedRole === "vendor") {
            return "Vendor Details";
          } else if (selectedRole === "tenant") {
            return "Tenant Details";
          } else if (selectedRole === "owner") {
            return "Owner Details";
          } else if (selectedRole) {
            return "Staff Details";
          }
          return "Details";
        case "review":
          return "Review & Send";
        default:
          return tabId;
      }
    },
    [selectedRole]
  );

  // The rules Send checks (invitationForm.isValid), run quietly and grouped by tab —
  // for the "needs attention" summary. Review repeats Details' fields, so it's left out;
  // the invite message is edited on Details even though tabFields lists it under role.
  const validationErrors = useMemo(
    () => customValidation(invitationForm.values),
    [customValidation, invitationForm.values]
  );
  const sectionIssues = useMemo(
    () =>
      getFormIssues(validationErrors, [
        { id: "role", label: getTabLabel("role"), fields: ["role"] },
        {
          id: "details",
          label: getTabLabel("details"),
          fields: [...tabFields.details, "metadata.inviteMessage"],
        },
      ]),
    [validationErrors, tabFields, getTabLabel]
  );

  return {
    activeTab,
    selectedRole,
    messageCount,
    showInviteMessage,
    invitationForm,
    hasTabErrors,
    sectionIssues,
    isTabVisible,
    getTabLabel,
    handleTabChange,
    handleRoleSelect,
    handleDepartmentSelect,
    selectedDepartment,
    handleMessageCountChange,
    handleShowInviteMessageToggle,
    resetForm,
    validateAll,
    setActiveTab: handleTabChange,
    isDevMode: shouldUseDefaultData(),
  };
}

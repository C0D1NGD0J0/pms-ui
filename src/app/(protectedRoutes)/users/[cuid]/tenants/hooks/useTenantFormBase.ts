import { useForm } from "@mantine/form";
import { getFormIssues } from "@utils/formIssues";
import { useCallback, useState, useMemo } from "react";
import { zod4Resolver } from "mantine-form-zod-resolver";
import type { FormIssue } from "@components/FormIssuesSummary";
import {
  defaultTenantFormValues,
  tenantFormSchema,
  TenantFormValues,
} from "@validations/tenant.validations";

const tenantTabFields: Record<string, string[]> = {
  personal: [
    "personalInfo.firstName",
    "personalInfo.lastName",
    "personalInfo.email",
    "personalInfo.phoneNumber",
    "personalInfo.displayName",
    "personalInfo.headline",
    "personalInfo.bio",
    "personalInfo.location",
    "personalInfo.dob",
  ],
  pets: ["tenantInfo.pets"],
  emergency: [
    "tenantInfo.emergencyContact.name",
    "tenantInfo.emergencyContact.phone",
    "tenantInfo.emergencyContact.email",
    "tenantInfo.emergencyContact.relationship",
  ],
  employment: ["tenantInfo.employerInfo"],
  // Keyed by tab id — the References tab's id is "references"
  references: ["tenantInfo.rentalReferences"],
};

export function useTenantFormBase({
  initialValues = defaultTenantFormValues,
}: {
  initialValues?: TenantFormValues;
} = {}) {
  const [activeTab, setActiveTab] = useState("personal");

  const tenantForm = useForm<TenantFormValues>({
    initialValues,
    validateInputOnBlur: true,
    validateInputOnChange: false,
    validate: zod4Resolver(tenantFormSchema),
  });

  // The rules Save checks (tenantForm.isValid), run quietly and grouped by tab —
  // for the "needs attention" summary
  const validationErrors = useMemo(
    () => zod4Resolver(tenantFormSchema)(tenantForm.values),
    [tenantForm.values]
  );
  const getSectionIssues = useCallback(
    (sections: { id: string; label: string }[]): FormIssue[] =>
      getFormIssues(
        validationErrors,
        sections.map((section) => ({
          ...section,
          fields: tenantTabFields[section.id] ?? [],
        }))
      ),
    [validationErrors]
  );

  const hasTabErrors = useCallback(
    (tabId: string): boolean => {
      const fields = tenantTabFields[tabId] ?? [];
      return fields.some(
        (field) => !!tenantForm.errors[field as keyof typeof tenantForm.errors]
      );
    },
    [tenantForm.errors]
  );

  const handleNestedChange = useCallback(
    (path: string) => (value: any) => {
      tenantForm.setFieldValue(path as any, value);
    },
    [tenantForm]
  );

  const addEmployerInfo = useCallback(() => {
    const currentEmployers = tenantForm.values.tenantInfo.employerInfo || [];
    tenantForm.setFieldValue("tenantInfo.employerInfo", [
      ...currentEmployers,
      {
        companyName: "",
        position: "",
        monthlyIncome: 0,
        contactPerson: "",
        companyAddress: "",
        contactEmail: "",
      },
    ]);
  }, [tenantForm]);

  const removeEmployerInfo = useCallback(
    (index: number) => {
      const currentEmployers = tenantForm.values.tenantInfo.employerInfo || [];
      tenantForm.setFieldValue(
        "tenantInfo.employerInfo",
        currentEmployers.filter((_, i) => i !== index)
      );
    },
    [tenantForm]
  );

  const addRentalReference = useCallback(() => {
    const currentReferences =
      tenantForm.values.tenantInfo.rentalReferences || [];
    tenantForm.setFieldValue("tenantInfo.rentalReferences", [
      ...currentReferences,
      {
        landlordName: "",
        landlordEmail: "",
        landlordContact: "",
        durationMonths: 0,
        reasonForLeaving: "",
        propertyAddress: "",
      },
    ]);
  }, [tenantForm]);

  const removeRentalReference = useCallback(
    (index: number) => {
      const currentReferences =
        tenantForm.values.tenantInfo.rentalReferences || [];
      tenantForm.setFieldValue(
        "tenantInfo.rentalReferences",
        currentReferences.filter((_, i) => i !== index)
      );
    },
    [tenantForm]
  );

  const addPet = useCallback(() => {
    const currentPets = tenantForm.values.tenantInfo.pets || [];
    tenantForm.setFieldValue("tenantInfo.pets", [
      ...currentPets,
      {
        type: "",
        breed: "",
        isServiceAnimal: false,
      },
    ]);
  }, [tenantForm]);

  const removePet = useCallback(
    (index: number) => {
      const currentPets = tenantForm.values.tenantInfo.pets || [];
      tenantForm.setFieldValue(
        "tenantInfo.pets",
        currentPets.filter((_, i) => i !== index)
      );
    },
    [tenantForm]
  );

  const handleProfilePhotoChange = useCallback(
    (file: File | null) => {
      if (file) {
        const currentAvatar = tenantForm.values.personalInfo.avatar || {
          url: "",
          filename: "",
          key: "",
        };
        tenantForm.setFieldValue("personalInfo.avatar", {
          ...currentAvatar,
          filename: file.name,
          file,
        });
      } else {
        tenantForm.setFieldValue("personalInfo.avatar", {
          url: "",
          filename: "",
          key: "",
          file: undefined,
        });
      }
    },
    [tenantForm]
  );

  return {
    tenantForm,
    activeTab,
    setActiveTab,
    hasTabErrors,
    getSectionIssues,
    handleNestedChange,
    handleProfilePhotoChange,
    addEmployerInfo,
    removeEmployerInfo,
    addRentalReference,
    removeRentalReference,
    addPet,
    removePet,
  };
}

"use client";

import React, { ChangeEvent } from "react";
import { UseFormReturnType } from "@mantine/form";
import { IClient } from "@interfaces/client.interface";
import { FormSection } from "@components/FormLayout/formSection";
import { UpdateClientDetailsFormData } from "@src/validations/client.validations";
import {
  FileInput,
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  Select,
} from "@components/FormElements";

interface IdentificationTabProps {
  clientInfo: IClient;
  clientForm?: UseFormReturnType<UpdateClientDetailsFormData>;
}

export const IdentificationTab: React.FC<IdentificationTabProps> = ({
  clientInfo,
  clientForm,
}) => {
  const isEditMode = !!clientForm;

  const formatDateForInput = (date: string | Date | null) => {
    if (!date) return "";
    if (typeof date === "string") return date.split("T")[0];
    return date.toISOString().split("T")[0];
  };

  const handleIdentificationChange = (
    field: string,
    value: string | boolean | File | null
  ) => {
    if (clientForm) {
      clientForm.setFieldValue("identification", {
        ...clientForm.values.identification,
        [field]: value,
      });
    }
  };

  return (
    <div className="resource-form">
      <FormSection
        title="Identity Verification"
        description="Legal identification documents and verification status"
      >
        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="idType" label="ID Type" />
            <Select
              id="idType"
              name="identification.idType"
              value={clientForm?.values.identification?.idType || ""}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                isEditMode
                  ? handleIdentificationChange("idType", e.target.value)
                  : void 0
              }
              disabled={!isEditMode}
              options={[
                { value: "", label: "Select ID type" },
                { value: "passport", label: "Passport" },
                { value: "driverLicense", label: "Driver License" },
                { value: "nationalId", label: "National ID" },
                { value: "businessLicense", label: "Business License" },
              ]}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="idNumber" label="ID Number" />
            <FormInput
              id="idNumber"
              name="identification.idNumber"
              onChange={(e) =>
                isEditMode
                  ? handleIdentificationChange("idNumber", e.target.value)
                  : void 0
              }
              placeholder="Enter ID number"
              value={clientForm?.values.identification?.idNumber || ""}
              disabled={!isEditMode}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="issueDate" label="Issue Date" />
            <FormInput
              type="date"
              id="issueDate"
              name="identification.issueDate"
              value={formatDateForInput(
                clientForm?.values.identification?.issueDate || null
              )}
              onChange={(e) =>
                isEditMode
                  ? handleIdentificationChange("issueDate", e.target.value)
                  : void 0
              }
              disabled={!isEditMode}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="expiryDate" label="Expiry Date" />
            <FormInput
              type="date"
              id="expiryDate"
              name="identification.expiryDate"
              value={formatDateForInput(
                clientForm?.values.identification?.expiryDate || null
              )}
              onChange={(e) =>
                isEditMode
                  ? handleIdentificationChange("expiryDate", e.target.value)
                  : void 0
              }
              disabled={!isEditMode}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="authority" label="Issuing Authority" />
            <FormInput
              id="authority"
              name="identification.authority"
              onChange={(e) =>
                isEditMode
                  ? handleIdentificationChange("authority", e.target.value)
                  : void 0
              }
              placeholder="Enter issuing authority"
              value={clientForm?.values.identification?.authority || ""}
              disabled={!isEditMode}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="issuingState" label="Issuing State/Country" />
            <FormInput
              id="issuingState"
              name="identification.issuingState"
              onChange={(e) =>
                isEditMode
                  ? handleIdentificationChange("issuingState", e.target.value)
                  : void 0
              }
              placeholder="Enter issuing state or country"
              value={clientForm?.values.identification?.issuingState || ""}
              disabled={!isEditMode}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="idimage" label="ID Document Image" />
            <FileInput
              accept="image/*,.pdf"
              onChange={(file) =>
                isEditMode
                  ? handleIdentificationChange(
                      "idimage",
                      Array.isArray(file) ? file[0] : file
                    )
                  : void 0
              }
              instructionText="Upload a clear photo or scan of your ID document (JPG, PNG, PDF)"
            />
          </FormField>
        </div>

        <div className="form-fields checkbox-fields">
          <FormField>
            <Checkbox
              id="dataProcessingConsent"
              name="identification.dataProcessingConsent"
              checked={
                clientForm?.values.identification?.dataProcessingConsent ||
                false
              }
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                isEditMode
                  ? handleIdentificationChange(
                      "dataProcessingConsent",
                      e.target.checked
                    )
                  : void 0
              }
              label="Data Processing Consent"
              disabled={!isEditMode}
            />
          </FormField>
        </div>

        {clientInfo.isVerified && (
          <div className="info-banner">
            <i className="bx bx-check-circle"></i>
            <div>
              <strong>Account Verified</strong>
              <p>Your account has been successfully verified.</p>
            </div>
          </div>
        )}
      </FormSection>
    </div>
  );
};

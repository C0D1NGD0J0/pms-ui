"use client";

import { clientService } from "@services/client";
import { UseFormReturnType } from "@mantine/form";
import React, { ChangeEvent, useState } from "react";
import { IClient } from "@interfaces/client.interface";
import { useNotification } from "@hooks/useNotification";
import { FormSection } from "@components/FormLayout/formSection";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { UpdateClientDetailsFormData } from "@src/validations/client.validations";
import {
  FileInput,
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  Select,
  Button,
} from "@components/FormElements";

interface IdentificationTabProps {
  clientInfo: IClient;
  clientForm?: UseFormReturnType<UpdateClientDetailsFormData>;
}

export const IdentificationTab: React.FC<IdentificationTabProps> = ({
  clientInfo,
  clientForm,
}) => {
  const form = clientForm;
  const isEditMode = !!clientForm;
  const permissions = useUnifiedPermissions();
  const { message } = useNotification();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formatDateForInput = (date: string | Date | null) => {
    if (!date) return "";
    if (typeof date === "string") {
      return date.split("T")[0];
    }
    return date.toISOString().split("T")[0];
  };

  const currentIdentification = isEditMode
    ? form?.values.identification || clientInfo.identification
    : clientInfo.identification;

  const handleIdentificationChange = (
    field: string,
    value: string | boolean | File | null
  ) => {
    if (form) {
      form.setFieldValue("identification", {
        ...form.values.identification,
        [field]: value,
      });
    }
  };

  const canSubmitForVerification = () => {
    return (
      permissions.isSuperAdmin &&
      !clientInfo.isVerified &&
      currentIdentification?.idType &&
      currentIdentification?.idNumber &&
      currentIdentification?.expiryDate &&
      currentIdentification?.authority &&
      currentIdentification?.issuingState &&
      currentIdentification?.dataProcessingConsent === true
    );
  };

  const handleSubmitVerification = async () => {
    setIsSubmitting(true);
    try {
      await clientService.verifyAccount(clientInfo.cuid);
      message.success("Account verified successfully!");
      // Refresh the page to update verification status
      window.location.reload();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || "Failed to verify account. Please check your information and try again.";
      message.error(errorMessage);
    } finally {
      setIsSubmitting(false);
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
              value={currentIdentification.idType || ""}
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
                {
                  value: "businessRegistration",
                  label: "Business Registration",
                },
              ]}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="idNumber" label="ID Number" />
            <FormInput
              id="idNumber"
              onChange={(e) =>
                isEditMode
                  ? handleIdentificationChange("idNumber", e.target.value)
                  : void 0
              }
              placeholder="Enter ID number"
              name="identification.idNumber"
              value={currentIdentification.idNumber || ""}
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
              value={formatDateForInput(
                currentIdentification.issueDate || null
              )}
              name="identification.issueDate"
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
              onChange={(e) =>
                isEditMode
                  ? handleIdentificationChange("expiryDate", e.target.value)
                  : void 0
              }
              value={formatDateForInput(
                currentIdentification.expiryDate || null
              )}
              name="identification.expiryDate"
              disabled={!isEditMode}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField>
            <FormLabel htmlFor="authority" label="Issuing Authority" />
            <FormInput
              id="authority"
              onChange={(e) =>
                isEditMode
                  ? handleIdentificationChange("authority", e.target.value)
                  : void 0
              }
              name="identification.authority"
              placeholder="Enter issuing authority"
              value={currentIdentification.authority}
              disabled={!isEditMode}
            />
          </FormField>
          <FormField>
            <FormLabel htmlFor="issuingState" label="Issuing State/Country" />
            <FormInput
              id="issuingState"
              onChange={(e) =>
                isEditMode
                  ? handleIdentificationChange("issuingState", e.target.value)
                  : void 0
              }
              name="identification.issuingState"
              placeholder="Enter issuing state or country"
              value={currentIdentification.issuingState}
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
              checked={currentIdentification.dataProcessingConsent || false}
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

        {/* Verification Section */}
        {permissions.isSuperAdmin && !clientInfo.isVerified && (
          <div className="form-fields" style={{ marginTop: "2rem", paddingTop: "2rem", borderTop: "1px solid var(--border-color)" }}>
            <div style={{ marginBottom: "1rem" }}>
              <h4 style={{ marginBottom: "0.5rem" }}>Account Verification</h4>
              <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
                Once all required identification information is filled, submit your account for verification.
                All fields above must be completed before submitting.
              </p>
            </div>
            <Button
              label={isSubmitting ? "Submitting..." : "Submit for Verification"}
              onClick={handleSubmitVerification}
              disabled={!canSubmitForVerification() || isSubmitting}
              className="btn-primary"
              icon={<i className={isSubmitting ? "bx bx-loader-alt bx-spin" : "bx bx-check-circle"}></i>}
            />
          </div>
        )}

        {/* Verified Badge */}
        {clientInfo.isVerified && (
          <div className="form-fields" style={{ marginTop: "2rem", paddingTop: "2rem", borderTop: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "1rem", backgroundColor: "var(--success-bg, #d4edda)", borderRadius: "8px", border: "1px solid var(--success-color, #28a745)" }}>
              <i className="bx bx-check-circle" style={{ fontSize: "1.5rem", color: "var(--success-color, #28a745)" }}></i>
              <div>
                <strong style={{ color: "var(--success-color, #155724)" }}>Account Verified</strong>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--success-text, #155724)" }}>
                  Your account has been successfully verified.
                </p>
              </div>
            </div>
          </div>
        )}
      </FormSection>
    </div>
  );
};

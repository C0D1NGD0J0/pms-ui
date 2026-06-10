"use client";
import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { PropertyFormValues } from "@interfaces/property.interface";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { FormField, FormLabel, FileInput } from "@components/FormElements";

interface Props {
  permission: ReturnType<typeof useUnifiedPermissions>;
  propertyForm: UseFormReturnType<PropertyFormValues>;
  documentTypeOptions: {
    value: "deed" | "tax" | "insurance" | "inspection" | "other" | "lease";
    label: string;
  }[];
}

export function DocumentsTab({ propertyForm: form }: Props) {
  const handleFilesChange = (files: any) => {
    // Handle both images and documents
    form.setFieldValue("images", files);
    form.setFieldValue("documents", files);
  };

  return (
    <>
      <div className="mb-4">
        <h4 className="mb-2">Photos & Documents</h4>
        <div className="form-fields">
          <FormField
            error={{
              msg:
                (form.errors.images as string) ||
                (form.errors.documents as string) ||
                "",
              touched: form.isTouched("images") || form.isTouched("documents"),
            }}
          >
            <FormLabel htmlFor="propertyFiles" label="Upload Files" />
            <FileInput
              onChange={handleFilesChange}
              accept="image/*,.pdf,.doc,.docx"
              multiImage={true}
              instructionText="Select property photos and documents"
              maxFiles={30}
              totalSizeAllowed={150}
            />
            <p className="muted mt-1 text-small">
              Upload property images and documents (JPG, PNG, PDF, DOC, DOCX)
            </p>
          </FormField>
        </div>
      </div>
    </>
  );
}

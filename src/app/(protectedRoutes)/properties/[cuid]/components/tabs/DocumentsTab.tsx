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
  const handleImagesChange = (files: File | File[] | null) => {
    const fileList = files ? (Array.isArray(files) ? files : [files]) : [];
    // Raw File objects — prepareRequestData converts to FormData at submit time
    form.setFieldValue(
      "images",
      fileList as unknown as typeof form.values.images
    );
  };

  const handleDocumentsChange = (files: File | File[] | null) => {
    const fileList = files ? (Array.isArray(files) ? files : [files]) : [];
    form.setFieldValue(
      "documents",
      fileList as unknown as typeof form.values.documents
    );
  };

  return (
    <>
      <div className="mb-4">
        <h4 className="mb-2">Property Photos</h4>
        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors.images as string) || "",
              touched: form.isTouched("images"),
            }}
          >
            <FormLabel htmlFor="propertyImages" label="Upload Photos" />
            <FileInput
              onChange={handleImagesChange}
              accept="image/*"
              multiImage={true}
              fileType="image"
              instructionText="JPG, PNG or WEBP (max 5MB each)"
              maxFiles={10}
              totalSizeAllowed={50}
            />
          </FormField>
        </div>
      </div>

      <div className="mb-4">
        <h4 className="mb-2">Documents</h4>
        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors.documents as string) || "",
              touched: form.isTouched("documents"),
            }}
          >
            <FormLabel htmlFor="propertyDocuments" label="Upload Documents" />
            <FileInput
              onChange={handleDocumentsChange}
              accept=".pdf,.doc,.docx"
              multiImage={true}
              fileType="document"
              instructionText="PDF, DOC or DOCX (max 20MB each)"
              maxFiles={20}
              totalSizeAllowed={100}
            />
          </FormField>
        </div>
      </div>
    </>
  );
}

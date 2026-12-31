"use client";
import Image from "next/image";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { useTranslations } from "next-intl";
import React, { useState, useMemo } from "react";
import { UseFormReturnType } from "@mantine/form";
import { UploadStatusBadge } from "@components/Badge";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import {
  PropertyFormValues,
  OwnershipType,
} from "@interfaces/property.interface";
import {
  UseOptimisticMediaReturn,
  useFilePreviewUrls,
} from "@hooks/useOptimisticMedia";
import {
  FormField,
  FormLabel,
  FileInput,
  Button,
  Select,
} from "@components/FormElements";

const VERIFICATION_DOC_TYPE: Record<OwnershipType, string> = {
  company_owned: "deed",
  external_owner: "authorization_letter",
  self_owned: "proof_of_ownership",
};

const COMMON_OPTIONS = [
  { value: "photo", label: "Property Photo" },
  { value: "tax", label: "Tax Document" },
  { value: "insurance", label: "Insurance Document" },
  { value: "inspection", label: "Inspection Report" },
  { value: "lease", label: "Lease Agreement" },
  { value: "other", label: "Other" },
];

const VERIFICATION_DOC_OPTION: Record<
  OwnershipType,
  { value: string; label: string }
> = {
  company_owned: { value: "deed", label: "Deed / Title Document" },
  external_owner: {
    value: "authorization_letter",
    label: "Authorization Letter",
  },
  self_owned: {
    value: "proof_of_ownership",
    label: "Proof of Ownership",
  },
};

const DOC_TYPE_LABELS: Record<string, string> = {
  photo: "Photo",
  deed: "Deed / Title",
  authorization_letter: "Authorization Letter",
  proof_of_ownership: "Proof of Ownership",
  tax: "Tax",
  insurance: "Insurance",
  inspection: "Inspection",
  lease: "Lease",
  other: "Other",
};

function getFileOptions(
  ownershipType?: OwnershipType | null,
  skipped?: boolean
) {
  if (!ownershipType || skipped) return COMMON_OPTIONS;
  return [VERIFICATION_DOC_OPTION[ownershipType], ...COMMON_OPTIONS];
}

interface Props {
  permission: ReturnType<typeof useUnifiedPermissions>;
  propertyForm: UseFormReturnType<PropertyFormValues>;
  documentTypeOptions: { value: string; label: string }[];
  ownershipType?: OwnershipType | null;
  /** Upload state of the files being saved (edit page) — drives the status badges. */
  media?: UseOptimisticMediaReturn;
  /** Re-submits the form after a failed upload. */
  onRetryUpload?: () => void;
}

export function DocumentsTab({
  propertyForm: form,
  ownershipType,
  media,
  onRetryUpload,
}: Props) {
  const t = useTranslations("properties.ownership.verification");
  const tUpload = useTranslations("common.upload");
  const [skippedVerification, setSkippedVerification] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");

  const requiredDocType = ownershipType
    ? VERIFICATION_DOC_TYPE[ownershipType]
    : null;

  const hasVerificationDoc = requiredDocType
    ? form.values.documents?.some(
        (doc: any) => doc.documentType === requiredDocType
      )
    : false;

  const isPhoto = selectedCategory === "photo";

  const handleFileUpload = (files: File | File[] | null) => {
    const fileList = files ? (Array.isArray(files) ? files : [files]) : [];
    if (fileList.length === 0) return;

    if (isPhoto) {
      const existing = form.values.images || [];
      form.setFieldValue("images", [
        ...existing,
        ...fileList.map((f) => ({ file: f })),
      ] as unknown as typeof form.values.images);
    } else {
      const docType = selectedCategory || undefined;
      const existingDocs = (form.values.documents || []).filter(
        (doc: any) => !(docType && doc.documentType === docType)
      );
      form.setFieldValue("documents", [
        ...existingDocs,
        ...fileList.map((f) => ({
          file: f,
          ...(docType ? { documentType: docType } : {}),
        })),
      ] as unknown as typeof form.values.documents);

      if (docType === requiredDocType) {
        setSkippedVerification(false);
      }
    }
  };

  const dropPendingUpload = (file?: File) => {
    const pending = media?.findByFile(file);
    if (pending) media?.remove(pending.id);
  };

  const handleRemoveDoc = (index: number) => {
    const docs = [...(form.values.documents || [])];
    const [removed] = docs.splice(index, 1) as { file?: File }[];
    dropPendingUpload(removed?.file);
    form.setFieldValue(
      "documents",
      docs as unknown as typeof form.values.documents
    );
  };

  const handleRemoveImage = (index: number) => {
    const imgs = [...(form.values.images || [])];
    const [removed] = imgs.splice(index, 1) as { file?: File }[];
    dropPendingUpload(removed?.file);
    form.setFieldValue("images", imgs as unknown as typeof form.values.images);
  };

  const showVerificationPrompt =
    requiredDocType && !hasVerificationDoc && !skippedVerification;
  const showSkippedWarning =
    requiredDocType && !hasVerificationDoc && skippedVerification;

  // Entries are either new picks ({ file }) or saved media from the API
  // ({ url, filename, ... }) when editing an existing property.
  const uploadedDocs = (form.values.documents || []) as {
    file?: File;
    filename?: string;
    documentType?: string;
  }[];
  const uploadedImages = (form.values.images || []) as {
    file?: File;
    url?: string;
    filename?: string;
  }[];
  const hasUploads = uploadedImages.length > 0 || uploadedDocs.length > 0;

  // New image picks have no url until saved — preview them from a local object URL
  const pickedImageFiles = useMemo(
    () =>
      ((form.values.images || []) as { file?: File }[])
        .map((img) => img.file)
        .filter((file): file is File => file instanceof File),
    [form.values.images]
  );
  const previewUrls = useFilePreviewUrls(pickedImageFiles);

  const renderUploadStatus = (file?: File) => {
    if (!file) return null;
    const pending = media?.findByFile(file);
    if (!pending) return <UploadStatusBadge status="unsaved" />;
    return (
      <>
        <UploadStatusBadge status={pending.status} />
        {pending.status === "failed" && onRetryUpload && (
          <Button
            label={tUpload("retry")}
            onClick={onRetryUpload}
            className="btn-sm btn-outline"
            icon={<Icon name="bx-refresh" />}
          />
        )}
      </>
    );
  };

  return (
    <>
      {showVerificationPrompt && (
        <Banner
          type="info"
          icon="bx-shield-quarter"
          title={t("required")}
          description={t(
            ownershipType === "company_owned"
              ? "deedDesc"
              : ownershipType === "external_owner"
                ? "authLetterDesc"
                : "proofDesc"
          )}
          className="mb-4"
          actions={[
            {
              label: t("skipForNow"),
              onClick: () => setSkippedVerification(true),
              variant: "secondary",
            },
          ]}
        />
      )}

      {showSkippedWarning && (
        <Banner
          type="warning"
          icon="bx-info-circle"
          title={t("skipWarning")}
          className="mb-4"
          actions={[
            {
              label: "Upload now",
              onClick: () => setSkippedVerification(false),
              variant: "primary",
            },
          ]}
        />
      )}

      <div className="form-fields">
        <FormField>
          <FormLabel
            htmlFor="fileCategory"
            label="What are you uploading?"
            required
          />
          <Select
            id="fileCategory"
            name="fileCategory"
            options={getFileOptions(ownershipType, skippedVerification)}
            value={selectedCategory}
            placeholder="Select file type"
            onChange={(e: string | React.ChangeEvent<HTMLSelectElement>) => {
              const val = typeof e === "string" ? e : e.target.value;
              setSelectedCategory(val);
            }}
          />
        </FormField>
      </div>

      {selectedCategory && (
        <div className="form-fields mt-3">
          <FormField>
            <FormLabel
              htmlFor="fileUpload"
              label={`Upload ${isPhoto ? "Photos" : "Document"}`}
            />
            <FileInput
              onChange={handleFileUpload}
              accept={isPhoto ? "image/*" : ".pdf"}
              multiImage={isPhoto}
              fileType={isPhoto ? "image" : "document"}
              instructionText={
                isPhoto
                  ? "JPG, PNG or WEBP (max 5MB each)"
                  : "PDF only (max 20MB each)"
              }
              maxFiles={isPhoto ? 10 : 20}
              totalSizeAllowed={isPhoto ? 50 : 100}
              resetAfterChange
            />
          </FormField>
        </div>
      )}

      {hasUploads && (
        <div className="file-input-container mt-4">
          <h4 className="mb-2">
            Uploaded Files ({uploadedImages.length + uploadedDocs.length})
          </h4>
          <div className="selected-files">
            <div className="files-grid">
              {uploadedImages.map((img, i) => {
                const imageSrc =
                  img.url || (img.file ? previewUrls.get(img.file) : undefined);
                return (
                  <div key={`img-${i}`} className="file-item">
                    {imageSrc ? (
                      <div className="file-preview">
                        <Image
                          src={imageSrc}
                          alt={
                            img.file?.name || img.filename || `Photo ${i + 1}`
                          }
                          width={80}
                          height={80}
                          unoptimized
                        />
                      </div>
                    ) : (
                      <div className="file-icon">
                        <Icon name="bx-image" />
                      </div>
                    )}
                    <div className="file-info">
                      <span className="file-name">
                        {img.file?.name || img.filename || `Photo ${i + 1}`}
                      </span>
                      <span className="file-size">Photo</span>
                      {renderUploadStatus(img.file)}
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <Button
                        label=""
                        ariaLabel={tUpload("remove")}
                        onClick={() => handleRemoveImage(i)}
                        className="btn-sm btn-rounded btn-primary"
                        icon={<Icon name="bx-x" />}
                      />
                    </div>
                  </div>
                );
              })}
              {uploadedDocs.map((doc, i) => (
                <div key={`doc-${i}`} className="file-item">
                  <div className="file-icon">
                    <Icon name="bx-file" />
                  </div>
                  <div className="file-info">
                    <span className="file-name">
                      {doc.file?.name || doc.filename || `Document ${i + 1}`}
                    </span>
                    <span className="file-size">
                      {DOC_TYPE_LABELS[doc.documentType || ""] || "Document"}
                      {doc.file &&
                        ` · ${(doc.file.size / 1024 / 1024).toFixed(2)} MB`}
                    </span>
                    {renderUploadStatus(doc.file)}
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Button
                      label=""
                      ariaLabel={tUpload("remove")}
                      onClick={() => handleRemoveDoc(i)}
                      className="btn-sm btn-rounded btn-primary"
                      icon={<Icon name="bx-x" />}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

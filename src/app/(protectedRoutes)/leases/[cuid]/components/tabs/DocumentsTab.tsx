import React from "react";
import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { QueryKey } from "@tanstack/react-query";
import { UseFormReturnType } from "@mantine/form";
import { UploadStatusBadge } from "@components/Badge";
import { usePendingMedia } from "@hooks/useOptimisticMedia";
import { FormField, FormLabel, FileInput } from "@components/FormElements";
import {
  LeaseDocumentItem,
  LeaseFormValues,
} from "@interfaces/lease.interface";

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  existingDocuments?: LeaseDocumentItem[];
  /** Lease key the submitted documents are tracked under while they save. */
  pendingMediaKey?: QueryKey;
}

// Must match the API upload config for `leaseDocument[*].file` (PDF only, 10 files, 10MB each).
// PDF only because the active lease_agreement document is what gets sent to e-signature.
// The API decides the type: uploads become the agreement only until the lease is first signed.
const LEASE_DOCUMENT_MAX_FILES = 10;

export const DocumentsTab = ({
  leaseForm,
  existingDocuments = [],
  pendingMediaKey,
}: Props) => {
  const t = useTranslations("leases");
  const pendingDocuments = usePendingMedia(pendingMediaKey ?? []);

  // FileInput reports the full current selection on every add/remove, so replace the list
  const handleFilesChange = (files: File | File[] | null) => {
    const fileList = files ? (Array.isArray(files) ? files : [files]) : [];
    leaseForm.setFieldValue(
      "leaseDocument",
      fileList.map((file) => ({ file }))
    );
  };

  return (
    <>
      <div className="mb-4">
        <h4 className="mb-2">{t("documents.title")}</h4>

        {existingDocuments.length > 0 && (
          <div className="mb-3">
            <p className="form-help-text mb-2">
              {t("documents.previousUploads")}
            </p>
            <ul className="lease-doc-list">
              {existingDocuments.map((doc, i) => (
                <li key={doc.key ?? i} className="lease-doc-list__item">
                  <Link
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="lease-doc-list__link"
                  >
                    <Icon name="bx-file" />
                    {doc.filename}
                  </Link>
                  {doc.uploadedAt && (
                    <span className="lease-doc-list__date">
                      {new Date(doc.uploadedAt).toLocaleDateString()}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {pendingDocuments.length > 0 && (
          <ul className="lease-doc-list mb-3">
            {pendingDocuments.map((doc) => (
              <li key={doc.id} className="lease-doc-list__item">
                <span className="lease-doc-list__link">
                  <Icon name="bx-file" />
                  {doc.filename}
                </span>
                <UploadStatusBadge status={doc.status} />
              </li>
            ))}
          </ul>
        )}

        <div className="form-fields">
          <FormField
            error={{
              msg: (leaseForm.errors.leaseDocument as string) || "",
              touched: leaseForm.isTouched("leaseDocument"),
            }}
          >
            <FormLabel
              htmlFor="leaseDocuments"
              label={t("documents.uploadLabel")}
            />
            <FileInput
              onChange={handleFilesChange}
              accept=".pdf,application/pdf"
              fileType="document"
              multiImage={true}
              instructionText="Select lease agreements and related documents (PDF, up to 10MB each)"
              maxFiles={LEASE_DOCUMENT_MAX_FILES}
              totalSizeAllowed={50}
            />
            <p className="muted mt-1 text-small">{t("documents.uploadDesc")}</p>
            <p className="muted mt-1 text-small">
              {t("documents.signedUploadNote")}
            </p>
          </FormField>
        </div>
      </div>
    </>
  );
};

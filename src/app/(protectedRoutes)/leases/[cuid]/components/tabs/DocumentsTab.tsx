import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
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
  handleOnChange: (e: any, field?: string) => void;
  existingDocuments?: LeaseDocumentItem[];
}

export const DocumentsTab = ({
  leaseForm,
  handleOnChange,
  existingDocuments = [],
}: Props) => {
  const t = useTranslations("leases");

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
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="lease-doc-list__link"
                  >
                    <Icon name="bx-file" />
                    {doc.filename}
                  </a>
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
              onChange={(files) => handleOnChange(files, "leaseDocument")}
              accept=".pdf,.doc,.docx"
              multiImage={true}
              instructionText="Select lease agreements and related documents"
              maxFiles={10}
              totalSizeAllowed={50}
            />
            <p className="muted mt-1 text-small">{t("documents.uploadDesc")}</p>
          </FormField>
        </div>
      </div>
    </>
  );
};

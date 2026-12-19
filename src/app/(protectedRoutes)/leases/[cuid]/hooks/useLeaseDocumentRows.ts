import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { formatDate } from "@utils/dateFormatter";
import type { DocumentData } from "@components/UserDetail";
import { getVisibleLeaseDocuments } from "@utils/leaseHelpers";
import type { LeaseDocumentItem } from "@interfaces/lease.interface";

// "application/pdf" → "PDF"; Word's long vendor types → "DOCX"
const fileKind = (mimeType = "") => {
  if (
    mimeType.includes("wordprocessingml") ||
    mimeType === "application/msword"
  )
    return "DOCX";
  const subtype = mimeType.split("/").pop() || "";
  return subtype.length && subtype.length <= 5 ? subtype.toUpperCase() : "File";
};

/** Rows for the shared DocumentsTab: current versions only, signed lease first. */
export function useLeaseDocumentRows(
  documents: LeaseDocumentItem[] = []
): DocumentData[] {
  const t = useTranslations("leases.documents");

  return useMemo(
    () =>
      getVisibleLeaseDocuments(documents).map((doc, i) => ({
        id: `${doc.key}-${i}`,
        title: t.has(`types.${doc.documentType}`)
          ? t(`types.${doc.documentType}`)
          : doc.documentType
              .replace(/_/g, " ")
              .replace(/\b\w/g, (l) => l.toUpperCase()),
        type: doc.documentType,
        subtitle: `${fileKind(doc.mimeType)} • ${(doc.size / 1024).toFixed(0)} KB • ${t(
          "uploaded",
          { date: formatDate(doc.uploadedAt, { displayFormat: "shortMonth" }) }
        )}`,
        icon: doc.documentType.includes("lease") ? "lease" : "document",
        status: "valid" as const,
        url: doc.url,
      })),
    [documents, t]
  );
}

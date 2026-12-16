import React from "react";
import { useRouter } from "next/navigation";
import { DocumentsList, Document } from "@components/Property";
import { IPropertyDocument } from "@interfaces/property.interface";

export function DocumentsTab({
  propertyDocuments,
  editHref,
}: {
  propertyDocuments: IPropertyDocument["documents"];
  // Edit page's Documents section; only passed to users who can edit the property
  editHref?: string;
}) {
  const router = useRouter();
  const documents: Document[] = (propertyDocuments ?? []).map((d: any) => ({
    id:
      d._id ??
      d.id ??
      `${d.url ?? d.fileUrl ?? ""}-${d.filename ?? "unknown-file"}-${d.title ?? "untitled-document"}-${d.documentType ?? d.type ?? "document"}`,
    title: d.title ?? d.filename ?? "Untitled Document",
    description: d.description ?? "",
    icon: "bx-file",
    type: d.documentType ?? d.type ?? "Document",
    status: d.status ?? undefined,
    uploadedAt: d.uploadedAt ?? d.createdAt,
    url: d.url ?? d.fileUrl,
    filename: d.filename,
  }));

  const handleDownload = () => {};

  return (
    <DocumentsList
      viewType="landlord"
      onDownload={handleDownload}
      documents={documents}
      onUpload={editHref ? () => router.push(editHref) : undefined}
    />
  );
}

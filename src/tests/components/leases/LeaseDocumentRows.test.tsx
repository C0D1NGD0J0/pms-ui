import React from "react";
import { DocumentsTab } from "@components/UserDetail";
import { render, screen } from "@testing-library/react";
import type { LeaseDocumentItem } from "@interfaces/lease.interface";
import { useLeaseDocumentRows } from "@app/(protectedRoutes)/leases/[cuid]/hooks/useLeaseDocumentRows";

const doc = (
  documentType: string,
  status: LeaseDocumentItem["status"] = "active"
): LeaseDocumentItem => ({
  documentType,
  status,
  url: `https://files.example.com/${documentType}-${status}.pdf`,
  key: `${documentType}-${status}`,
  filename: `${documentType}.pdf`,
  mimeType: "application/pdf",
  size: 4096,
  uploadedAt: "2026-01-05T00:00:00.000Z",
  uploadedBy: "user-1",
});

const LeaseDocuments = ({ documents }: { documents: LeaseDocumentItem[] }) => (
  <DocumentsTab userType="tenant" documents={useLeaseDocumentRows(documents)} />
);

describe("Lease documents list (tenant portal and PM lease page)", () => {
  it("lists the signed lease first and hides superseded versions", () => {
    render(
      <LeaseDocuments
        documents={[
          doc("lease_agreement"),
          doc("other"),
          doc("signed_lease", "inactive"),
          doc("signed_lease"),
        ]}
      />
    );

    const titles = screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.textContent ?? "");
    expect(titles).toHaveLength(3);
    expect(titles[0]).toContain("Signed Lease");
    expect(titles[1]).toContain("Lease Agreement");
    expect(screen.getAllByText(/Uploaded Jan 5, 2026/)).toHaveLength(3);
  });

  it("shows readable types and file kinds, not raw codes", () => {
    render(<LeaseDocuments documents={[doc("signed_lease")]} />);

    expect(screen.getByText("signed lease")).toBeInTheDocument();
    expect(screen.queryByText(/signed_lease/)).toBeNull();
    expect(screen.getByText(/^PDF • 4 KB/)).toBeInTheDocument();
  });

  it("opens the document's signed url", () => {
    const open = jest.spyOn(window, "open").mockImplementation(() => null);
    render(<LeaseDocuments documents={[doc("signed_lease")]} />);

    screen.getByRole("button", { name: /Download/ }).click();

    expect(open).toHaveBeenCalledWith(
      "https://files.example.com/signed_lease-active.pdf",
      "_blank",
      "noopener,noreferrer"
    );
    open.mockRestore();
  });
});

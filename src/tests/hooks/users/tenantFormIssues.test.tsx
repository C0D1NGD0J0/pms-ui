import { renderHook, act } from "@testing-library/react";
import { useTenantFormBase } from "@app/(protectedRoutes)/users/[cuid]/tenants/hooks/useTenantFormBase";

const tabs = [
  { id: "personal", label: "Personal Info" },
  { id: "employment", label: "Employment" },
  { id: "references", label: "References" },
  { id: "pets", label: "Pets" },
  { id: "emergency", label: "Emergency Contact" },
];

describe("useTenantFormBase — getSectionIssues", () => {
  it("files a bad rental reference under the References tab (tab id 'references')", () => {
    const { result } = renderHook(() => useTenantFormBase());

    act(() => {
      result.current.tenantForm.setFieldValue(
        "personalInfo.firstName",
        "Jordan"
      );
      result.current.tenantForm.setFieldValue("personalInfo.lastName", "Lee");
      result.current.tenantForm.setFieldValue(
        "personalInfo.email",
        "jordan@example.com"
      );
      result.current.tenantForm.setFieldValue("tenantInfo.rentalReferences", [
        { landlordName: "Pat Owner", landlordEmail: "not-an-email" },
      ] as any);
    });

    const issues = result.current.getSectionIssues(tabs);
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sectionId: "references",
          label: "References",
        }),
      ])
    );
    expect(issues.some((issue) => issue.sectionId === null)).toBe(false);
  });
});

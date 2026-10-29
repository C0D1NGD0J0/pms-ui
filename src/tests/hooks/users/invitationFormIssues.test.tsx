import { renderHook, act } from "@testing-library/react";
import { useInvitationFormBase } from "@app/(protectedRoutes)/users/[cuid]/add-users/hooks/useInvitationFormBase";

describe("useInvitationFormBase — sectionIssues", () => {
  it("files a missing supervisor under the role's Details tab", () => {
    const { result } = renderHook(() => useInvitationFormBase());

    act(() => {
      result.current.handleRoleSelect("staff" as any);
    });
    act(() => {
      const form = result.current.invitationForm;
      form.setFieldValue("personalInfo.firstName", "Sam");
      form.setFieldValue("personalInfo.lastName", "Staff");
      form.setFieldValue("inviteeEmail", "sam@example.com");
      form.setFieldValue("employeeInfo.jobTitle", "Coordinator");
      form.setFieldValue("employeeInfo.department", "operations");
    });

    expect(result.current.sectionIssues).toEqual([
      expect.objectContaining({
        sectionId: "details",
        label: "Staff Details",
        message: "Select who this person reports to",
      }),
    ]);
  });
});

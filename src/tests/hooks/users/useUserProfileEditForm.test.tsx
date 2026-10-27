import React from "react";
import { userService } from "@services/users";
import { useNotification } from "@hooks/useNotification";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useUserProfileEditForm } from "@app/(protectedRoutes)/users/shared-hooks/useUserProfileEditForm";

jest.mock("@services/users");
jest.mock("@hooks/useNotification");

const mockedUserService = userService as jest.Mocked<typeof userService>;
const mockedUseNotification = useNotification as jest.MockedFunction<
  typeof useNotification
>;

const mockOpenNotification = jest.fn();

const mockEmployeeData = {
  profile: {
    firstName: "Alice",
    lastName: "Walker",
    fullName: "Alice Walker",
    displayName: "Alice Walker",
    email: "alice@example.com",
    phoneNumber: "555-010-1234",
    about: "Senior PM",
    uid: "user-alice",
    roles: ["manager"],
    isActive: true,
    userType: "employee" as const,
    avatar: { url: "" },
    contact: { phone: "555-0101", email: "alice@example.com" },
  },
  status: "active",
  properties: [],
  tasks: [],
  documents: [],
  employeeInfo: {
    employeeId: "EMP-042",
    hireDate: "2023-01-15",
    tenure: "1 year",
    employmentType: "Full-Time",
    department: "operations",
    position: "manager",
    directManager: "Bob Smith",
    supervisorUid: "SUPBOB000001",
    skills: [],
    officeInfo: { address: "", city: "", workHours: "" },
    emergencyContact: { name: "", relationship: "", phone: "" },
    stats: {
      propertiesManaged: 3,
      unitsManaged: 20,
      tasksCompleted: 50,
      onTimeRate: "90%",
      rating: "4.5",
      activeTasks: 2,
    },
    performance: {
      taskCompletionRate: "90%",
      tenantSatisfaction: "4.5",
      avgOccupancyRate: "88%",
      avgResponseTime: "3h",
    },
    tags: [],
  },
};

describe("useUserProfileEditForm", () => {
  let queryClient: QueryClient;

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    mockedUseNotification.mockReturnValue({
      openNotification: mockOpenNotification,
    } as any);

    jest.clearAllMocks();
  });

  // ── Form initialisation ─────────────────────────────────────────────────

  describe("form initialisation from employee data", () => {
    it("pre-fills personal info fields from userData.profile", async () => {
      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      expect(result.current.form.values.personalInfo.lastName).toBe("Walker");
      expect(result.current.form.values.personalInfo.email).toBe(
        "alice@example.com"
      );
      expect(result.current.form.values.personalInfo.phoneNumber).toBe(
        "555-010-1234"
      );
    });

    it("pre-fills employeeInfo from userData.employeeInfo", async () => {
      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.employeeInfo.employeeId).toBe(
          "EMP-042"
        )
      );

      expect(result.current.form.values.employeeInfo.department).toBe(
        "operations"
      );
      expect(result.current.form.values.employeeInfo.jobTitle).toBe("manager");
    });

    it("uses supervisorUid for reportsTo (not the display name)", async () => {
      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.employeeInfo.reportsTo).toBe(
          "SUPBOB000001"
        )
      );
    });

    it("leaves reportsTo blank when supervisorUid is absent (avoids name corruption)", async () => {
      const dataWithoutSupervisorUid = {
        ...mockEmployeeData,
        employeeInfo: {
          ...mockEmployeeData.employeeInfo,
          supervisorUid: "",
          directManager: "Bob Smith",
        },
      };

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: dataWithoutSupervisorUid,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      // Must be blank — should NOT fall back to the display name string.
      expect(result.current.form.values.employeeInfo.reportsTo).toBe("");
    });

    it("derives permission checkboxes from department on load", async () => {
      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData, // department: "operations"
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.employeeInfo.permissions).toEqual(
          expect.arrayContaining([
            "properties",
            "tenants",
            "maintenance",
            "reports",
          ])
        )
      );
    });

    it("does not populate employeeInfo fields for vendor userType", async () => {
      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "vendor",
            userData: mockEmployeeData,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      expect(result.current.form.values.employeeInfo.department).toBe("");
      expect(result.current.form.values.employeeInfo.reportsTo).toBe("");
    });
  });

  // ── handleSubmit payload construction ───────────────────────────────────

  describe("handleSubmit payload", () => {
    it("omits employeeId and startDate when canEditSensitiveFields is false", async () => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
            canEditSensitiveFields: false,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() =>
        expect(mockedUserService.updateUserProfile).toHaveBeenCalled()
      );

      const payload = mockedUserService.updateUserProfile.mock.calls[0][2];
      expect(payload.employeeInfo).not.toHaveProperty("employeeId");
      expect(payload.employeeInfo).not.toHaveProperty("startDate");
    });

    it("sends the supervisor's uid as employeeInfo.reportsTo", async () => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.employeeInfo.reportsTo).toBe(
          "SUPBOB000001"
        )
      );

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() =>
        expect(mockedUserService.updateUserProfile).toHaveBeenCalled()
      );
      const payload = mockedUserService.updateUserProfile.mock.calls[0][2];
      expect(payload.employeeInfo.reportsTo).toBe("SUPBOB000001");
    });

    it("includes employeeId and startDate when canEditSensitiveFields is true", async () => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
            canEditSensitiveFields: true,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() =>
        expect(mockedUserService.updateUserProfile).toHaveBeenCalled()
      );

      const payload = mockedUserService.updateUserProfile.mock.calls[0][2];
      expect(payload.employeeInfo).toHaveProperty("employeeId");
      expect(payload.employeeInfo).toHaveProperty("startDate");
    });

    it("never includes email in the payload", async () => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
            canEditSensitiveFields: true,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() =>
        expect(mockedUserService.updateUserProfile).toHaveBeenCalled()
      );

      const payload = mockedUserService.updateUserProfile.mock.calls[0][2];
      expect(payload.personalInfo).not.toHaveProperty("email");
    });

    it("derives displayName from firstName + lastName when displayName is empty", async () => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });

      const dataWithoutDisplayName = {
        ...mockEmployeeData,
        profile: { ...mockEmployeeData.profile, displayName: "" },
      };

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: dataWithoutDisplayName,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() =>
        expect(mockedUserService.updateUserProfile).toHaveBeenCalled()
      );

      const payload = mockedUserService.updateUserProfile.mock.calls[0][2];
      expect(payload.personalInfo.displayName).toBe("Alice Walker");
    });
  });

  // ── Role mutation ────────────────────────────────────────────────────────

  describe("role mutation", () => {
    it("fires roleMutation when pendingRole differs from currentRole", async () => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });
      mockedUserService.assignUserRole.mockResolvedValue({ success: true });

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
            currentRole: "staff",
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      act(() => {
        result.current.setPendingRole("manager");
      });

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() =>
        expect(mockedUserService.assignUserRole).toHaveBeenCalledWith(
          "c1",
          "u1",
          "manager"
        )
      );
    });

    it("does NOT fire roleMutation when pendingRole equals currentRole", async () => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
            currentRole: "manager",
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      act(() => {
        result.current.setPendingRole("manager"); // same as currentRole
      });

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() =>
        expect(mockedUserService.updateUserProfile).toHaveBeenCalled()
      );

      expect(mockedUserService.assignUserRole).not.toHaveBeenCalled();
    });

    it("does NOT fire roleMutation when no role change is requested", async () => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
            currentRole: "staff",
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() =>
        expect(mockedUserService.updateUserProfile).toHaveBeenCalled()
      );

      expect(mockedUserService.assignUserRole).not.toHaveBeenCalled();
    });
  });

  // ── Success / error feedback ─────────────────────────────────────────────

  describe("notifications", () => {
    it("shows success notification after profile update", async () => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() =>
        expect(mockOpenNotification).toHaveBeenCalledWith(
          "success",
          "Employee Updated",
          expect.any(String)
        )
      );
    });

    it("shows error notification when update fails", async () => {
      mockedUserService.updateUserProfile.mockRejectedValue({
        response: { data: { message: "Forbidden" } },
      });

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() =>
        expect(mockOpenNotification).toHaveBeenCalledWith(
          "error",
          "Update Failed",
          "Forbidden"
        )
      );
    });

    it("calls onSuccess callback after successful update", async () => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });
      const onSuccess = jest.fn();

      const { result } = renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData,
            onSuccess,
          }),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );

      act(() => {
        result.current.handleSubmit();
      });

      await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    });
  });
  describe("department change", () => {
    const renderStaffForm = (
      canChangeDepartment: boolean,
      currentRole = "staff"
    ) =>
      renderHook(
        () =>
          useUserProfileEditForm({
            cuid: "c1",
            uid: "u1",
            userType: "employee",
            userData: mockEmployeeData, // department: "operations"
            currentRole,
            canChangeDepartment,
          }),
        { wrapper }
      );

    const submitWithDepartment = async (
      result: { current: ReturnType<typeof useUserProfileEditForm> },
      department: string
    ) => {
      await waitFor(() =>
        expect(result.current.form.values.personalInfo.firstName).toBe("Alice")
      );
      act(() => {
        result.current.form.setFieldValue(
          "employeeInfo.department",
          department
        );
      });
      act(() => {
        result.current.handleSubmit();
      });
      await waitFor(() =>
        expect(mockedUserService.updateUserProfile).toHaveBeenCalled()
      );
    };

    beforeEach(() => {
      mockedUserService.updateUserProfile.mockResolvedValue({ success: true });
      mockedUserService.assignDepartment.mockResolvedValue({ success: true });
    });

    it("saves a changed staff department through assignDepartment, not the profile", async () => {
      const { result } = renderStaffForm(true);

      await submitWithDepartment(result, "accounting");

      await waitFor(() =>
        expect(mockedUserService.assignDepartment).toHaveBeenCalledWith(
          "c1",
          "u1",
          "accounting"
        )
      );
      const payload = mockedUserService.updateUserProfile.mock.calls[0][2];
      expect(payload.employeeInfo).not.toHaveProperty("department");
    });

    it("skips assignDepartment when the department is unchanged", async () => {
      const { result } = renderStaffForm(true);

      await submitWithDepartment(result, "operations");

      expect(mockedUserService.assignDepartment).not.toHaveBeenCalled();
    });

    it("skips assignDepartment for someone who can't change departments", async () => {
      const { result } = renderStaffForm(false);

      await submitWithDepartment(result, "accounting");

      expect(mockedUserService.assignDepartment).not.toHaveBeenCalled();
    });

    it("skips assignDepartment for non-staff, whose access doesn't use a department", async () => {
      const { result } = renderStaffForm(true, "manager");

      await submitWithDepartment(result, "accounting");

      expect(mockedUserService.assignDepartment).not.toHaveBeenCalled();
    });
  });
});

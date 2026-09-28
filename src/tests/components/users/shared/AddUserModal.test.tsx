import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@tests/utils/test-utils";
import { AddUserModal } from "@components/UserManagement/AddUserModal";

type AddUserModalProps = React.ComponentProps<typeof AddUserModal>;

const emptyEmployeePayload = {
  personalInfo: { firstName: "", lastName: "", phoneNumber: "" },
  inviteeEmail: "",
  role: "staff",
  status: "pending",
  metadata: {
    inviteMessage: "",
    expectedStartDate: undefined,
    attachments: undefined,
  },
  employeeInfo: {
    jobTitle: "",
    department: "",
    employeeId: "",
    reportsTo: "",
    startDate: undefined,
    permissions: [],
  },
};

const emptyVendorPayload = {
  personalInfo: { firstName: "", lastName: "", phoneNumber: "" },
  inviteeEmail: "",
  role: "vendor",
  status: "pending",
  metadata: {
    inviteMessage: "",
    expectedStartDate: undefined,
    attachments: undefined,
  },
  vendorInfo: {
    companyName: "",
    businessType: "",
    servicesOffered: {},
    primaryService: "",
    contactPerson: { name: "", jobTitle: "", email: "", phone: "" },
  },
};

const typeInto = (labelText: RegExp, value: string) => {
  fireEvent.change(screen.getByLabelText(labelText), { target: { value } });
};

const getForm = (): HTMLFormElement => {
  const form = document.querySelector("form.resource-form");
  if (!form) throw new Error("AddUserModal form not rendered");
  return form as HTMLFormElement;
};

const submitForm = () => {
  fireEvent.submit(getForm());
};

const fillInviteeDetails = () => {
  typeInto(/first name/i, "Jane");
  typeInto(/last name/i, "Doe");
  typeInto(/email address/i, "jane@example.com");
  typeInto(/^phone number/i, "555-0100");
};

describe("AddUserModal", () => {
  const onClose = jest.fn();
  const onSubmit = jest.fn();

  const renderModal = (overrides: Partial<AddUserModalProps> = {}) => {
    const props: AddUserModalProps = {
      userType: "employee",
      isOpen: true,
      onClose,
      onSubmit,
      ...overrides,
    };
    return render(<AddUserModal {...props} />);
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Rendering", () => {
    it("renders nothing when isOpen is false", () => {
      renderModal({ isOpen: false });

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByText("Add New Employee")).not.toBeInTheDocument();
    });

    it("renders the shared invitee fields", () => {
      renderModal();

      expect(screen.getByLabelText(/first name/i)).toHaveValue("");
      expect(screen.getByLabelText(/last name/i)).toHaveValue("");
      expect(screen.getByLabelText(/email address/i)).toHaveAttribute(
        "type",
        "email"
      );
      expect(screen.getByLabelText(/^phone number/i)).toHaveAttribute(
        "type",
        "tel"
      );
    });

    it("renders the employee title, section and employee details", () => {
      renderModal({ userType: "employee" });

      expect(screen.getByText("Add New Employee")).toBeInTheDocument();
      expect(screen.getByText("Personal Information")).toBeInTheDocument();
      expect(screen.getByText("Employee Information")).toBeInTheDocument();
      expect(screen.getByLabelText(/job title/i)).toBeInTheDocument();
      expect(screen.queryByText("Company Information")).not.toBeInTheDocument();
    });

    it("renders the vendor title, section and vendor details", () => {
      renderModal({ userType: "vendor" });

      expect(screen.getByText("Add New Vendor")).toBeInTheDocument();
      expect(screen.getByText("Invitee Details")).toBeInTheDocument();
      expect(screen.getByText("Company Information")).toBeInTheDocument();
      expect(screen.getByLabelText(/company name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/contact name/i)).toBeInTheDocument();
      expect(
        screen.queryByText("Employee Information")
      ).not.toBeInTheDocument();
    });

    it("renders Cancel and Send Invitation buttons", () => {
      renderModal();

      expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
      expect(
        screen.getByRole("button", { name: "Send Invitation" })
      ).toHaveAttribute("type", "submit");
    });
  });

  describe("Validation", () => {
    it("marks first name, last name and email as required", () => {
      renderModal();

      expect(screen.getByLabelText(/first name/i)).toBeRequired();
      expect(screen.getByLabelText(/last name/i)).toBeRequired();
      expect(screen.getByLabelText(/email address/i)).toBeRequired();
      expect(screen.getByLabelText(/^phone number/i)).not.toBeRequired();
    });

    it("marks employee job title as required", () => {
      renderModal({ userType: "employee" });

      expect(screen.getByLabelText(/job title/i)).toBeRequired();
    });

    it("marks vendor contact name and contact email as required", () => {
      renderModal({ userType: "vendor" });

      expect(screen.getByLabelText(/contact name/i)).toBeRequired();
      expect(screen.getByLabelText(/contact email/i)).toBeRequired();
      expect(screen.getByLabelText(/company name/i)).not.toBeRequired();
    });

    it("reports the form as invalid while required fields are empty", () => {
      renderModal();

      expect(getForm().checkValidity()).toBe(false);
    });

    it("reports an invalid email address", () => {
      renderModal();

      typeInto(/email address/i, "not-an-email");

      expect(screen.getByLabelText(/email address/i)).toBeInvalid();
    });

    it("reports the employee form as valid once required fields are filled", () => {
      renderModal({ userType: "employee" });

      fillInviteeDetails();
      typeInto(/job title/i, "Leasing Agent");

      expect(getForm().checkValidity()).toBe(true);
    });
  });

  describe("Role assignment", () => {
    it("assigns the staff role for employee invitations", () => {
      renderModal({ userType: "employee" });

      submitForm();

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ role: "staff" })
      );
    });

    it("assigns the vendor role for vendor invitations", () => {
      renderModal({ userType: "vendor" });

      submitForm();

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ role: "vendor" })
      );
    });
  });

  describe("Submission", () => {
    it("submits the complete initial employee shape when untouched", () => {
      renderModal({ userType: "employee" });

      submitForm();

      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith(emptyEmployeePayload);
    });

    it("submits the complete initial vendor shape when untouched", () => {
      renderModal({ userType: "vendor" });

      submitForm();

      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith(emptyVendorPayload);
    });

    it("submits entered employee data with nested field paths", () => {
      renderModal({ userType: "employee" });

      fillInviteeDetails();
      typeInto(/job title/i, "Leasing Agent");
      typeInto(/employee id/i, "EMP-042");
      typeInto(/reports to/i, "Bob Manager");
      fireEvent.click(screen.getByRole("button", { name: "Send Invitation" }));

      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith({
        ...emptyEmployeePayload,
        personalInfo: {
          firstName: "Jane",
          lastName: "Doe",
          phoneNumber: "555-0100",
        },
        inviteeEmail: "jane@example.com",
        employeeInfo: {
          ...emptyEmployeePayload.employeeInfo,
          jobTitle: "Leasing Agent",
          employeeId: "EMP-042",
          reportsTo: "Bob Manager",
        },
      });
    });

    it("stores the employee start date as a Date", () => {
      renderModal({ userType: "employee" });

      typeInto(/start date/i, "2026-10-01");
      submitForm();

      const payload = onSubmit.mock.calls[0][0];
      expect(payload.employeeInfo.startDate).toBeInstanceOf(Date);
      expect(payload.employeeInfo.startDate.toISOString()).toContain(
        "2026-10-01"
      );
    });

    it("submits entered vendor data with nested contact person fields", () => {
      renderModal({ userType: "vendor" });

      fillInviteeDetails();
      typeInto(/company name/i, "Acme Plumbing");
      typeInto(/contact name/i, "John Smith");
      typeInto(/^job title/i, "Owner");
      typeInto(/contact email/i, "john@acme.com");
      typeInto(/contact phone/i, "555-0199");
      fireEvent.click(screen.getByRole("button", { name: "Send Invitation" }));

      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith({
        ...emptyVendorPayload,
        personalInfo: {
          firstName: "Jane",
          lastName: "Doe",
          phoneNumber: "555-0100",
        },
        inviteeEmail: "jane@example.com",
        vendorInfo: {
          ...emptyVendorPayload.vendorInfo,
          companyName: "Acme Plumbing",
          contactPerson: {
            name: "John Smith",
            jobTitle: "Owner",
            email: "john@acme.com",
            phone: "555-0199",
          },
        },
      });
    });

    it("does not call onClose when submitting", () => {
      renderModal();

      submitForm();

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe("Submitting state", () => {
    it("shows loading text and disables both buttons while submitting", () => {
      renderModal({ isSubmitting: true });

      expect(
        screen.getByRole("button", { name: "Sending Invitation..." })
      ).toBeDisabled();
      expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
      expect(
        screen.queryByRole("button", { name: "Send Invitation" })
      ).not.toBeInTheDocument();
    });
  });

  describe("Close and reset", () => {
    it("calls onClose when Cancel is clicked", () => {
      renderModal();

      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("calls onClose when the header close button is clicked", () => {
      renderModal();

      const closeButton = document.querySelector("button.modal-close");
      if (!closeButton) throw new Error("Header close button not rendered");
      fireEvent.click(closeButton);

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("calls onClose when Escape is pressed", () => {
      renderModal();

      fireEvent.keyDown(document, { key: "Escape" });

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("clears entered values after Cancel", () => {
      renderModal({ userType: "employee" });

      fillInviteeDetails();
      typeInto(/job title/i, "Leasing Agent");
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(screen.getByLabelText(/first name/i)).toHaveValue("");
      expect(screen.getByLabelText(/email address/i)).toHaveValue("");
      expect(screen.getByLabelText(/job title/i)).toHaveValue("");
    });

    it("clears entered values after Escape", () => {
      renderModal({ userType: "vendor" });

      typeInto(/contact name/i, "John Smith");
      fireEvent.keyDown(document, { key: "Escape" });

      expect(screen.getByLabelText(/contact name/i)).toHaveValue("");
    });

    it("starts empty when reopened after a successful submit", () => {
      const props: AddUserModalProps = {
        userType: "employee",
        isOpen: true,
        onClose,
        onSubmit,
      };
      const { rerender } = renderModal(props);

      fillInviteeDetails();
      typeInto(/job title/i, "Leasing Agent");
      submitForm();
      expect(onSubmit).toHaveBeenCalledTimes(1);

      rerender(<AddUserModal {...props} isOpen={false} />);
      rerender(<AddUserModal {...props} isOpen={true} />);

      expect(screen.getByLabelText(/first name/i)).toHaveValue("");
      expect(screen.getByLabelText(/email address/i)).toHaveValue("");
      expect(screen.getByLabelText(/job title/i)).toHaveValue("");
    });

    it("restores the full employee initial shape (incl. metadata) after Cancel", () => {
      const { rerender } = renderModal({ userType: "employee" });

      fillInviteeDetails();
      typeInto(/job title/i, "Leasing Agent");
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      rerender(
        <AddUserModal
          userType="employee"
          isOpen={true}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      );
      submitForm();

      expect(onSubmit).toHaveBeenCalledWith(emptyEmployeePayload);
    });

    it("restores the full vendor initial shape (incl. primaryService and metadata) after Cancel", () => {
      const { rerender } = renderModal({ userType: "vendor" });

      fillInviteeDetails();
      typeInto(/company name/i, "Acme Plumbing");
      typeInto(/contact name/i, "John Smith");
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      rerender(
        <AddUserModal
          userType="vendor"
          isOpen={true}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      );
      submitForm();

      expect(onSubmit).toHaveBeenCalledWith(emptyVendorPayload);
    });
  });
});

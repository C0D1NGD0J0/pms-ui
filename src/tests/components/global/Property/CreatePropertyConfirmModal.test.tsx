import { render } from "@tests/utils/test-utils";
import { fireEvent, waitFor, screen } from "@testing-library/react";

// Mock createPortal so Modal renders in test DOM
jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: any) => node,
}));

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { fill, priority, unoptimized, ...rest } = props;
    return <img {...rest} />;
  },
}));

// Mock heavy child components to avoid deep dependency chains (uuid ESM, etc.)
jest.mock("@properties/components", () => ({
  BasicInfoTab: () => <div data-testid="basic-info-tab" />,
  FinancialTab: () => <div data-testid="financial-tab" />,
  PropertyInfoTab: () => <div data-testid="property-info-tab" />,
  AmenitiesTab: () => <div data-testid="amenities-tab" />,
  DocumentsTab: () => <div data-testid="documents-tab" />,
  OwnerTab: () => <div data-testid="owner-tab" />,
}));
jest.mock("@components/CsvUploadModal", () => ({
  CsvUploadModal: () => null,
}));

jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: jest.fn(() => ({
    isManagerOrAbove: true,
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: true,
  })),
}));

// Import after mocks are set up
import { CreatePropertyView } from "@app/(protectedRoutes)/properties/[cuid]/new/view";

const createMockForm = () => ({
  values: {
    propertyName: "Test Property",
    propertyType: "residential",
    status: "active",
    images: [],
    documents: [],
  },
  errors: {},
  setFieldValue: jest.fn(),
  getInputProps: jest.fn(() => ({ value: "", onChange: jest.fn() })),
  onSubmit: (handler: any) => (e: any) => {
    e?.preventDefault?.();
    handler({
      propertyName: "Test Property",
      propertyType: "residential",
      status: "active",
      images: [],
      documents: [],
    });
  },
  isValid: jest.fn(() => true),
  isTouched: jest.fn(() => false),
  validate: jest.fn(),
  validateField: jest.fn(),
  setValues: jest.fn(),
  reset: jest.fn(),
  key: jest.fn(),
});

const defaultProps = {
  cuid: "client-123",
  permission: {
    isManagerOrAbove: true,
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: true,
  } as any,
  activeTab: "documents",
  formConfig: {},
  saveAddress: jest.fn(),
  setActiveTab: jest.fn(),
  hasTabErrors: jest.fn(() => false),
  getSectionIssues: jest.fn(() => []),
  propertyForm: createMockForm() as any,
  handleOnChange: jest.fn(),
  propertyManagers: [],
  formConfigLoading: false,
  documentTypeOptions: [],
  propertyTypeOptions: [{ value: "residential", label: "Residential" }],
  propertyStatusOptions: [{ value: "active", label: "Active" }],
  isSubmitting: false,
  handleSubmit: jest.fn(),
  isCSVModalOpen: false,
  csvUploadConfig: {
    title: "",
    description: "",
    templateUrl: "",
    templateName: "",
    columns: [],
    serviceMethods: {
      validateCsv: jest.fn(),
      importCsv: jest.fn(),
    },
  } as any,
  handleOpenCSVModal: jest.fn(),
  handleCloseCSVModal: jest.fn(),
  handleReset: jest.fn(),
  handleNextTab: jest.fn(),
};

// Managers land on the create-method step first; step through to the manual flow.
const chooseManual = () => {
  const manualBtn = screen.queryByRole("button", {
    name: "Add a single property manually",
  });
  if (manualBtn) fireEvent.click(manualBtn);
};

// Helper: select ownership type to reveal the form
const selectOwnership = () => {
  chooseManual();
  fireEvent.click(screen.getByText("Company Owned"));
};

describe("CreatePropertyView — Confirm Modal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("does not show confirm modal initially", () => {
    render(<CreatePropertyView {...defaultProps} />);

    expect(
      screen.queryByText(/your property will be created/i)
    ).not.toBeInTheDocument();
  });

  it("shows ownership selector before the form", () => {
    render(<CreatePropertyView {...defaultProps} />);

    chooseManual();

    expect(screen.getByText("How is this property owned?")).toBeInTheDocument();
    expect(document.getElementById("propertyForm")).toBeNull();
  });

  it("shows confirm modal when form is submitted on documents tab", async () => {
    render(<CreatePropertyView {...defaultProps} />);
    selectOwnership();

    const form = document.getElementById("propertyForm")!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(
        screen.getByText(
          /your property will be created with the details provided/i
        )
      ).toBeInTheDocument();
    });
  });

  it("displays all three post-creation items", async () => {
    render(<CreatePropertyView {...defaultProps} />);
    selectOwnership();

    fireEvent.submit(document.getElementById("propertyForm")!);

    await waitFor(() => {
      expect(screen.getByText(/financial details/i)).toBeInTheDocument();
      expect(screen.getByText(/ownership information/i)).toBeInTheDocument();
      expect(screen.getByText(/management authorization/i)).toBeInTheDocument();
    });
  });

  it("closes modal and does not submit on Go Back", async () => {
    render(<CreatePropertyView {...defaultProps} />);
    selectOwnership();

    fireEvent.submit(document.getElementById("propertyForm")!);

    await waitFor(() => {
      expect(
        screen.getByText(/your property will be created/i)
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /go back/i }));

    await waitFor(() => {
      expect(
        screen.queryByText(/your property will be created/i)
      ).not.toBeInTheDocument();
    });

    expect(defaultProps.handleSubmit).not.toHaveBeenCalled();
  });

  it("calls handleSubmit when Create Property is confirmed", async () => {
    render(<CreatePropertyView {...defaultProps} />);
    selectOwnership();

    fireEvent.submit(document.getElementById("propertyForm")!);

    await waitFor(() => {
      expect(
        screen.getByText(/your property will be created/i)
      ).toBeInTheDocument();
    });

    // Modal footer confirm button — find by the translated label text
    const confirmBtn = screen.getByRole("button", {
      name: /create property/i,
    });
    fireEvent.click(confirmBtn);

    expect(defaultProps.handleSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ propertyName: "Test Property" })
    );
  });

  it("closes modal on header X button", async () => {
    render(<CreatePropertyView {...defaultProps} />);
    selectOwnership();

    fireEvent.submit(document.getElementById("propertyForm")!);

    await waitFor(() => {
      expect(
        screen.getByText(/your property will be created/i)
      ).toBeInTheDocument();
    });

    // Modal close button is rendered by Button component with .modal-close class
    const closeBtn = document.querySelector(".modal-close") as HTMLElement;
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(
        screen.queryByText(/your property will be created/i)
      ).not.toBeInTheDocument();
    });
  });

  it("disables confirm button when isSubmitting is true", async () => {
    // First open the modal with isSubmitting=false so the form can submit
    const { rerender } = render(
      <CreatePropertyView {...defaultProps} isSubmitting={false} />
    );
    selectOwnership();

    fireEvent.submit(document.getElementById("propertyForm")!);

    await waitFor(() => {
      expect(
        screen.getByText(/your property will be created/i)
      ).toBeInTheDocument();
    });

    // Now rerender with isSubmitting=true — the modal confirm button should be disabled
    rerender(<CreatePropertyView {...defaultProps} isSubmitting={true} />);

    // When loading, the Button shows "Processing..." as aria-label
    const processingBtn = screen.getByRole("button", {
      name: /processing/i,
    });
    expect(processingBtn).toBeDisabled();
  });

  describe("verification warning", () => {
    it("warns the property will be unverified when no verification doc is attached", async () => {
      render(<CreatePropertyView {...defaultProps} />);
      selectOwnership();
      fireEvent.submit(document.getElementById("propertyForm")!);

      await waitFor(() =>
        expect(
          screen.getByText("This property will be created as unverified.")
        ).toBeInTheDocument()
      );
    });

    it("does not warn when the required document for the ownership type is attached", async () => {
      const form = createMockForm();
      form.values.documents = [{ documentType: "deed" }] as any;
      render(
        <CreatePropertyView {...defaultProps} propertyForm={form as any} />
      );
      selectOwnership(); // Company Owned → requires deed
      fireEvent.submit(document.getElementById("propertyForm")!);

      await waitFor(() =>
        expect(
          screen.getByText(
            /your property will be created with the details provided/i
          )
        ).toBeInTheDocument()
      );
      expect(
        screen.queryByText("This property will be created as unverified.")
      ).not.toBeInTheDocument();
    });

    it("still warns when a different ownership type's document is attached", async () => {
      const form = createMockForm();
      form.values.documents = [{ documentType: "proof_of_ownership" }] as any;
      render(
        <CreatePropertyView {...defaultProps} propertyForm={form as any} />
      );
      selectOwnership(); // Company Owned → proof_of_ownership doesn't count
      fireEvent.submit(document.getElementById("propertyForm")!);

      await waitFor(() =>
        expect(
          screen.getByText("This property will be created as unverified.")
        ).toBeInTheDocument()
      );
    });
  });

  describe("ownership selection", () => {
    it("stores the owner type and resets to the Basic tab", () => {
      const setActiveTab = jest.fn();
      const form = createMockForm();
      render(
        <CreatePropertyView
          {...defaultProps}
          propertyForm={form as any}
          setActiveTab={setActiveTab}
        />
      );
      chooseManual();
      fireEvent.click(screen.getByText("Self Owned"));

      expect(form.setFieldValue).toHaveBeenCalledWith(
        "owner.type",
        "self_owned"
      );
      expect(setActiveTab).toHaveBeenCalledWith("basic");
    });
  });
});

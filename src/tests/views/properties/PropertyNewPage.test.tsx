import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { fireEvent, render, screen } from "@testing-library/react";
import { EditPropertyFormValues } from "@interfaces/property.interface";
import { CreatePropertyView } from "@app/(protectedRoutes)/properties/[cuid]/new/view";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    refresh: jest.fn(),
  })),
  useSearchParams: jest.fn(() => ({
    get: jest.fn().mockReturnValue(null),
  })),
  usePathname: jest.fn(() => "/"),
  useParams: jest.fn(() => ({ cuid: "client-123" })),
}));
jest.mock("@src/hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: jest.fn(),
}));
jest.mock("@hooks/useScrollToTop", () => ({
  useScrollToTop: () => ({ scrollToTop: jest.fn() }),
}));
// Not under test here; rendering it would need a QueryClient for its compliance lookup
jest.mock("@components/Compliance", () => ({
  PropertyComplianceDrawer: () => (
    <div data-testid="property-compliance-drawer" />
  ),
}));
jest.mock("@components/CsvUploadModal", () => ({
  CsvUploadModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid="csv-upload-modal" /> : null,
}));
jest.mock("@app/(protectedRoutes)/properties/[cuid]/components", () => ({
  BasicInfoTab: () => <div data-testid="basic-info-tab" />,
  PropertyInfoTab: () => <div data-testid="property-info-tab" />,
  AmenitiesTab: () => <div data-testid="amenities-tab" />,
  OwnerTab: () => <div data-testid="owner-tab" />,
  DocumentsTab: ({ ownershipType }: { ownershipType: string | null }) => (
    <div data-testid="documents-tab" data-ownership-type={ownershipType} />
  ),
}));

type CreatePropertyViewProps = React.ComponentProps<typeof CreatePropertyView>;

const submittedValues = {
  name: "Sunset Villas",
  documents: [],
} as unknown as EditPropertyFormValues;

const buildPropertyForm = (
  overrides: Partial<{
    documents: { documentType: string }[];
    isValid: boolean;
  }> = {}
) =>
  ({
    values: { ...submittedValues, documents: overrides.documents ?? [] },
    isValid: jest.fn().mockReturnValue(overrides.isValid ?? true),
    reset: jest.fn(),
    setFieldValue: jest.fn(),
    onSubmit: jest.fn(
      (handler: (values: EditPropertyFormValues) => void) =>
        (event?: React.FormEvent) => {
          event?.preventDefault();
          handler(submittedValues);
        }
    ),
  }) as unknown as UseFormReturnType<EditPropertyFormValues>;

const buildProps = (
  overrides: Partial<CreatePropertyViewProps> = {}
): CreatePropertyViewProps => ({
  permission: {
    isManagerOrAbove: true,
  } as unknown as CreatePropertyViewProps["permission"],
  activeTab: "basic",
  formConfig: {},
  saveAddress: jest.fn(),
  setActiveTab: jest.fn(),
  hasTabErrors: jest.fn().mockReturnValue(false),
  getSectionIssues: jest.fn().mockReturnValue([]),
  propertyForm: buildPropertyForm(),
  handleOnChange: jest.fn(),
  propertyManagers: [],
  formConfigLoading: false,
  documentTypeOptions: [],
  propertyTypeOptions: [],
  propertyStatusOptions: [],
  isSubmitting: false,
  handleSubmit: jest.fn(),
  isCSVModalOpen: false,
  csvUploadConfig: {} as CreatePropertyViewProps["csvUploadConfig"],
  handleOpenCSVModal: jest.fn(),
  handleCloseCSVModal: jest.fn(),
  handleReset: jest.fn(),
  handleNextTab: jest.fn(),
  ...overrides,
});

// Managers land on the create-method step first; step through to the manual
// flow before interacting with the ownership selector.
const chooseManual = () => {
  const manualBtn = screen.queryByRole("button", {
    name: "Add a single property manually",
  });
  if (manualBtn) fireEvent.click(manualBtn);
};

const selectOwnership = (label: string) => {
  chooseManual();
  fireEvent.click(screen.getByText(label));
};

const getTabLabels = () =>
  screen.getAllByRole("tab").map((tab) => tab.textContent);

const openConfirmModal = (props: CreatePropertyViewProps) => {
  render(<CreatePropertyView {...props} />);
  selectOwnership("Company Owned");
  fireEvent.submit(document.getElementById("propertyForm") as HTMLElement);
};

describe("CreatePropertyView (new property page)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("loading state", () => {
    it("renders the loader instead of the form while form config loads", () => {
      render(
        <CreatePropertyView {...buildProps({ formConfigLoading: true })} />
      );

      expect(
        screen.queryByText("How is this property owned?")
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    });
  });

  describe("header", () => {
    it("renders the page title", () => {
      render(<CreatePropertyView {...buildProps()} />);

      expect(screen.getByText("New Property")).toBeInTheDocument();
    });

    it("shows the CSV upload button for managers and opens the modal", () => {
      const props = buildProps();
      render(<CreatePropertyView {...props} />);

      fireEvent.click(screen.getByRole("button", { name: "Upload CSV" }));

      expect(props.handleOpenCSVModal).toHaveBeenCalledTimes(1);
    });

    it("hides the CSV upload button below manager level", () => {
      render(
        <CreatePropertyView
          {...buildProps({
            permission: {
              isManagerOrAbove: false,
            } as unknown as CreatePropertyViewProps["permission"],
          })}
        />
      );

      expect(
        screen.queryByRole("button", { name: "Upload CSV" })
      ).not.toBeInTheDocument();
    });

    it("renders the CSV modal when isCSVModalOpen is true", () => {
      render(<CreatePropertyView {...buildProps({ isCSVModalOpen: true })} />);

      expect(screen.getByTestId("csv-upload-modal")).toBeInTheDocument();
    });
  });

  describe("create method step", () => {
    it("shows the method chooser first for managers", () => {
      render(<CreatePropertyView {...buildProps()} />);

      expect(
        screen.getByText("How would you like to add properties?")
      ).toBeInTheDocument();
      expect(
        screen.queryByText("How is this property owned?")
      ).not.toBeInTheDocument();
      expect(document.getElementById("propertyForm")).not.toBeInTheDocument();
    });

    it("opens the CSV modal when the import option is chosen", () => {
      const props = buildProps();
      render(<CreatePropertyView {...props} />);

      fireEvent.click(screen.getByText("Import from a CSV file"));

      expect(props.handleOpenCSVModal).toHaveBeenCalledTimes(1);
    });

    it("reveals the ownership selector when adding manually", () => {
      render(<CreatePropertyView {...buildProps()} />);

      chooseManual();

      expect(
        screen.getByText("How is this property owned?")
      ).toBeInTheDocument();
    });

    it("skips the method step for non-managers and shows ownership directly", () => {
      render(
        <CreatePropertyView
          {...buildProps({
            permission: {
              isManagerOrAbove: false,
            } as unknown as CreatePropertyViewProps["permission"],
          })}
        />
      );

      expect(
        screen.queryByText("How would you like to add properties?")
      ).not.toBeInTheDocument();
      expect(
        screen.getByText("How is this property owned?")
      ).toBeInTheDocument();
    });
  });

  describe("ownership type gating", () => {
    it("shows only the ownership selector before a type is chosen", () => {
      render(<CreatePropertyView {...buildProps()} />);

      chooseManual();

      expect(
        screen.getByText("How is this property owned?")
      ).toBeInTheDocument();
      expect(screen.queryByRole("tab")).not.toBeInTheDocument();
      expect(document.getElementById("propertyForm")).not.toBeInTheDocument();
    });

    it("reveals the form, sets owner.type and jumps to basic tab on selection", () => {
      const props = buildProps();
      render(<CreatePropertyView {...props} />);

      selectOwnership("Company Owned");

      expect(props.propertyForm.setFieldValue).toHaveBeenCalledWith(
        "owner.type",
        "company_owned"
      );
      expect(props.setActiveTab).toHaveBeenCalledWith("basic");
      expect(document.getElementById("propertyForm")).toBeInTheDocument();
      expect(screen.getByTestId("basic-info-tab")).toBeInTheDocument();
    });

    it("collapses the selector into a summary with a change action", () => {
      render(<CreatePropertyView {...buildProps()} />);

      selectOwnership("External Owner");

      expect(
        screen.queryByText("How is this property owned?")
      ).not.toBeInTheDocument();
      expect(screen.getByText("External Owner")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Change" })
      ).toBeInTheDocument();
    });

    it("returns to the selector when Change is clicked", () => {
      render(<CreatePropertyView {...buildProps()} />);

      selectOwnership("Self Owned");
      fireEvent.click(screen.getByRole("button", { name: "Change" }));

      expect(
        screen.getByText("How is this property owned?")
      ).toBeInTheDocument();
      expect(document.getElementById("propertyForm")).not.toBeInTheDocument();
    });

    it("passes the selected ownership type to the documents tab", () => {
      render(<CreatePropertyView {...buildProps()} />);

      selectOwnership("Self Owned");

      expect(screen.getByTestId("documents-tab")).toHaveAttribute(
        "data-ownership-type",
        "self_owned"
      );
    });
  });

  describe("tab rendering per ownership type", () => {
    it("omits the owner tab for company-owned properties", () => {
      render(<CreatePropertyView {...buildProps()} />);

      selectOwnership("Company Owned");

      expect(getTabLabels()).toEqual([
        "Basic Information",
        "Property Details",
        "Amenities",
        "Documents",
      ]);
      expect(screen.queryByTestId("owner-tab")).not.toBeInTheDocument();
    });

    it("adds an 'Owner & Authorization' tab for external owners", () => {
      render(<CreatePropertyView {...buildProps()} />);

      selectOwnership("External Owner");

      expect(getTabLabels()).toEqual([
        "Basic Information",
        "Property Details",
        "Amenities",
        "Owner & Authorization",
        "Documents",
      ]);
      expect(screen.getByTestId("owner-tab")).toBeInTheDocument();
    });

    it("adds an 'Owner Info' tab for self-owned properties", () => {
      render(<CreatePropertyView {...buildProps()} />);

      selectOwnership("Self Owned");

      expect(getTabLabels()).toContain("Owner Info");
      expect(screen.getByTestId("owner-tab")).toBeInTheDocument();
    });

    it("marks only the active tab content as visible", () => {
      render(
        <CreatePropertyView {...buildProps({ activeTab: "amenities" })} />
      );

      selectOwnership("Company Owned");

      expect(screen.getByTestId("amenities-tab").parentElement).toHaveClass(
        "active"
      );
      expect(screen.getByTestId("basic-info-tab").parentElement).toHaveClass(
        "hidden"
      );
    });

    it("flags tabs reported as having errors", () => {
      const hasTabErrors = jest.fn((tab: string) => tab === "property");
      render(<CreatePropertyView {...buildProps({ hasTabErrors })} />);

      selectOwnership("Company Owned");

      const propertyTab = screen.getByRole("tab", { name: /Property Details/ });
      const basicTab = screen.getByRole("tab", { name: /Basic Information/ });
      expect(propertyTab).toHaveClass("has-error");
      expect(basicTab).not.toHaveClass("has-error");
    });
  });

  describe("step navigation", () => {
    it("shows Next (not Create) before the last tab", () => {
      render(<CreatePropertyView {...buildProps({ activeTab: "basic" })} />);

      selectOwnership("Company Owned");

      expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Create" })
      ).not.toBeInTheDocument();
    });

    it("calls handleNextTab with the visible tab keys", () => {
      const props = buildProps({ activeTab: "basic" });
      render(<CreatePropertyView {...props} />);

      selectOwnership("External Owner");
      fireEvent.click(screen.getByRole("button", { name: "Next" }));

      expect(props.handleNextTab).toHaveBeenCalledWith([
        "basic",
        "property",
        "amenities",
        "owner",
        "documents",
      ]);
    });

    it("excludes the owner tab key for company-owned properties", () => {
      const props = buildProps({ activeTab: "basic" });
      render(<CreatePropertyView {...props} />);

      selectOwnership("Company Owned");
      fireEvent.click(screen.getByRole("button", { name: "Next" }));

      expect(props.handleNextTab).toHaveBeenCalledWith([
        "basic",
        "property",
        "amenities",
        "documents",
      ]);
    });

    it("shows the Create submit button on the last tab", () => {
      render(
        <CreatePropertyView {...buildProps({ activeTab: "documents" })} />
      );

      selectOwnership("Company Owned");

      expect(screen.getByRole("button", { name: "Create" })).toHaveAttribute(
        "type",
        "submit"
      );
      expect(
        screen.queryByRole("button", { name: "Next" })
      ).not.toBeInTheDocument();
    });

    it("disables Create when the form is invalid", () => {
      render(
        <CreatePropertyView
          {...buildProps({
            activeTab: "documents",
            propertyForm: buildPropertyForm({ isValid: false }),
          })}
        />
      );

      selectOwnership("Company Owned");

      expect(screen.getByRole("button", { name: "Create" })).toBeDisabled();
    });

    it("disables Create while submitting", () => {
      render(
        <CreatePropertyView
          {...buildProps({ activeTab: "documents", isSubmitting: true })}
        />
      );

      selectOwnership("Company Owned");

      expect(screen.getByRole("button", { name: "Create" })).toBeDisabled();
    });

    it("makes the form inert while submitting", () => {
      render(<CreatePropertyView {...buildProps({ isSubmitting: true })} />);

      selectOwnership("Company Owned");

      expect(document.getElementById("propertyForm")).toHaveAttribute("inert");
    });
  });

  describe("cancel", () => {
    it("calls handleReset when Cancel is clicked", () => {
      const props = buildProps();
      render(<CreatePropertyView {...props} />);

      selectOwnership("Company Owned");
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(props.handleReset).toHaveBeenCalledTimes(1);
      expect(props.handleSubmit).not.toHaveBeenCalled();
    });

    it("returns to the method chooser so the view matches the reset form", () => {
      render(<CreatePropertyView {...buildProps()} />);

      selectOwnership("External Owner");
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(
        screen.getByText("How would you like to add properties?")
      ).toBeInTheDocument();
      expect(screen.queryByRole("tab")).not.toBeInTheDocument();
      expect(document.getElementById("propertyForm")).not.toBeInTheDocument();
    });
  });

  describe("confirm-create modal", () => {
    it("lists ownership and authorization as post-creation steps for company-owned properties", () => {
      openConfirmModal(buildProps());

      expect(screen.getByText("Ownership information")).toBeInTheDocument();
      expect(screen.getByText("Management authorization")).toBeInTheDocument();
    });

    it.each(["External Owner", "Self Owned"])(
      "omits ownership and authorization post-creation steps for %s",
      (ownershipLabel) => {
        render(<CreatePropertyView {...buildProps()} />);
        selectOwnership(ownershipLabel);
        fireEvent.submit(
          document.getElementById("propertyForm") as HTMLElement
        );

        expect(screen.getByRole("dialog")).toBeInTheDocument();
        expect(
          screen.queryByText("Ownership information")
        ).not.toBeInTheDocument();
        expect(
          screen.queryByText("Management authorization")
        ).not.toBeInTheDocument();
      }
    );

    it("opens the confirmation modal instead of submitting directly", () => {
      const props = buildProps();

      openConfirmModal(props);

      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Create Property" })
      ).toBeInTheDocument();
      expect(props.handleSubmit).not.toHaveBeenCalled();
    });

    it("submits the pending values on confirm and closes the modal", () => {
      const props = buildProps();

      openConfirmModal(props);
      fireEvent.click(screen.getByRole("button", { name: "Create Property" }));

      expect(props.handleSubmit).toHaveBeenCalledTimes(1);
      expect(props.handleSubmit).toHaveBeenCalledWith(submittedValues);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("closes without submitting when Go Back is clicked", () => {
      const props = buildProps();

      openConfirmModal(props);
      fireEvent.click(screen.getByRole("button", { name: "Go Back" }));

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(props.handleSubmit).not.toHaveBeenCalled();
    });

    it("does not resubmit stale values after Go Back then a new confirm", () => {
      const props = buildProps();

      openConfirmModal(props);
      fireEvent.click(screen.getByRole("button", { name: "Go Back" }));
      fireEvent.submit(document.getElementById("propertyForm") as HTMLElement);
      fireEvent.click(screen.getByRole("button", { name: "Create Property" }));

      expect(props.handleSubmit).toHaveBeenCalledTimes(1);
    });

    it("shows the unverified warning when no verification document is attached", () => {
      openConfirmModal(buildProps());

      expect(
        screen.getByText("This property will be created as unverified.")
      ).toBeInTheDocument();
    });

    it("hides the unverified warning when the required document is attached", () => {
      openConfirmModal(
        buildProps({
          propertyForm: buildPropertyForm({
            documents: [{ documentType: "deed" }],
          }),
        })
      );

      expect(
        screen.queryByText("This property will be created as unverified.")
      ).not.toBeInTheDocument();
    });

    it("requires the document type matching the ownership type", () => {
      render(
        <CreatePropertyView
          {...buildProps({
            propertyForm: buildPropertyForm({
              documents: [{ documentType: "deed" }],
            }),
          })}
        />
      );

      selectOwnership("External Owner");
      fireEvent.submit(document.getElementById("propertyForm") as HTMLElement);

      expect(
        screen.getByText("This property will be created as unverified.")
      ).toBeInTheDocument();
    });

    it("accepts an authorization letter for external owners", () => {
      render(
        <CreatePropertyView
          {...buildProps({
            propertyForm: buildPropertyForm({
              documents: [{ documentType: "authorization_letter" }],
            }),
          })}
        />
      );

      selectOwnership("External Owner");
      fireEvent.submit(document.getElementById("propertyForm") as HTMLElement);

      expect(
        screen.queryByText("This property will be created as unverified.")
      ).not.toBeInTheDocument();
    });

    it("shows a loading, disabled confirm button while submitting", () => {
      const props = buildProps({ isSubmitting: true });

      openConfirmModal(props);

      const confirmButton = screen.getByRole("button", {
        name: "Processing...",
      });
      expect(confirmButton).toBeDisabled();
      expect(confirmButton).toHaveClass("btn-loading");
    });
  });
});

import React from "react";
import { render } from "@tests/utils/test-utils";
import { fireEvent, within, screen } from "@testing-library/react";
import { UnitsTab } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab";

const mockHandleAddAnotherUnit = jest.fn();
const mockShowUpgradeModal = jest.fn();
const mockCanCreate = jest.fn();
let mockHookState: Record<string, unknown> = {};

jest.mock(
  "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab/hook",
  () => ({ useUnitForm: () => mockHookState })
);

// Real list/editor; only the field sub-forms are stubbed
jest.mock(
  "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab/view",
  () => ({
    ...jest.requireActual(
      "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab/view"
    ),
    UnitBasicInfo: () => <div data-testid="unit-basic" />,
    UnitFinancialInfo: () => <div data-testid="unit-financial" />,
    UnitUtilities: () => <div data-testid="unit-utilities" />,
  })
);

let mockCsvConfig: any = null;
jest.mock("@components/CsvUploadModal", () => ({
  CsvUploadModal: ({ isOpen, config }: any) => {
    mockCsvConfig = config;
    return isOpen ? <div data-testid="csv-modal">{config.title}</div> : null;
  },
}));

jest.mock("@store/index", () => ({
  ...jest.requireActual("@store/index"),
  useAuth: () => ({ client: { cuid: "CUID1" } }),
}));

jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({
    canCreate: mockCanCreate,
    showUpgradeModal: mockShowUpgradeModal,
  }),
}));

const draftUnit = {
  puid: "u1",
  unitNumber: "101",
  unitType: "residential",
  specifications: { bedrooms: 3, bathrooms: 2 },
};
const savedUnit = {
  puid: "u2",
  id: "id-2",
  propertyId: "p-1",
  unitNumber: "102",
  unitType: "commercial",
};

const baseHookState = {
  unitForm: {
    values: { units: [] },
    errors: {},
    isTouched: jest.fn(),
    clearErrors: jest.fn(),
  },
  isVisible: jest.fn(() => true),
  formConfig: {
    unitTypes: [
      { value: "residential", label: "Residential" },
      { value: "commercial", label: "Commercial" },
    ],
    prefixOptions: [{ value: "numeric", label: "Numeric", example: "101" }],
  },
  customPrefix: "",
  isSubmitting: false,
  isDeleting: false,
  canAddUnit: true,
  currentUnit: null,
  validateUnit: jest.fn(() => ({ isValid: true, errors: [] })),
  handleSubmit: jest.fn(),
  handleOnChange: jest.fn(),
  handleCopyUnit: jest.fn(),
  unitNumberingScheme: "numeric",
  setUnitNumberingScheme: jest.fn(),
  handleUnitSelect: jest.fn(),
  handleRemoveUnit: jest.fn(),
  handleDeleteUnit: jest.fn(),
  handleLoadMore: jest.fn(),
  hasNextPage: false,
  isFetchingNextPage: false,
  allUnits: [],
  handleAddAnotherUnit: mockHandleAddAnotherUnit,
  isEditMode: false,
  newUnits: [],
  hasUnsavedChanges: false,
  propertyManagers: [],
  refreshUnits: jest.fn(),
  setCurrentUnit: jest.fn(),
};

const property = { pid: "PID1", unitInfo: { canAddUnit: true } } as any;

const withUnits = (overrides: Record<string, unknown> = {}) => {
  mockHookState = {
    ...baseHookState,
    allUnits: [draftUnit, savedUnit],
    newUnits: [draftUnit, savedUnit],
    ...overrides,
  };
};

const list = () => screen.getByRole("complementary", { name: "Units" });

describe("UnitsTab", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCanCreate.mockReturnValue(true);
    mockHookState = { ...baseHookState };
  });

  describe("empty state", () => {
    it("uses the shared EmptyState with title, description and Add Unit action", () => {
      const { container } = render(<UnitsTab property={property} />);

      expect(container.querySelector(".empty-state")).toBeInTheDocument();
      expect(screen.getByText("No units found")).toBeInTheDocument();
      expect(
        screen.getByText("Add units to this property to start managing them.")
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Add Unit" })).toBeEnabled();
    });

    it("adds a unit when the plan allows it", () => {
      render(<UnitsTab property={property} />);
      fireEvent.click(screen.getByRole("button", { name: "Add Unit" }));

      expect(mockHandleAddAnotherUnit).toHaveBeenCalled();
      expect(mockShowUpgradeModal).not.toHaveBeenCalled();
    });

    it("shows the upgrade modal instead when the unit limit is reached", () => {
      mockCanCreate.mockReturnValue(false);
      render(<UnitsTab property={property} />);
      fireEvent.click(screen.getByRole("button", { name: "Add Unit" }));

      expect(mockShowUpgradeModal).toHaveBeenCalled();
      expect(mockHandleAddAnotherUnit).not.toHaveBeenCalled();
    });

    it("disables Add Unit when the property can't take more units", () => {
      mockHookState = { ...baseHookState, canAddUnit: false };
      render(
        <UnitsTab property={{ unitInfo: { canAddUnit: false } } as any} />
      );
      expect(screen.getByRole("button", { name: "Add Unit" })).toBeDisabled();
    });
  });

  describe("CSV import", () => {
    it("opens the unit import when the page asks for it", () => {
      render(<UnitsTab property={property} isCsvImportOpen />);

      expect(screen.getByTestId("csv-modal")).toHaveTextContent(
        "Import Units via CSV"
      );
      expect(mockCsvConfig.templateUrl).toMatch(
        /\/api\/v1\/properties\/CUID1\/PID1\/units\/csv\/template$/
      );
    });

    it("leaves the import button to the page header", () => {
      withUnits();
      render(<UnitsTab property={property} />);

      expect(
        screen.queryByRole("button", { name: "Import CSV" })
      ).not.toBeInTheDocument();
      expect(screen.queryByTestId("csv-modal")).not.toBeInTheDocument();
    });

    it("refreshes the units once an import completes, not after a validation", () => {
      render(<UnitsTab property={property} />);

      mockCsvConfig.onJobComplete({ action: "validate", stage: "completed" });
      expect(baseHookState.refreshUnits).not.toHaveBeenCalled();

      mockCsvConfig.onJobComplete({ action: "import", stage: "completed" });
      expect(baseHookState.refreshUnits).toHaveBeenCalled();
    });
  });

  describe("closing the unit editor", () => {
    it("closes the open unit back to the select prompt", () => {
      withUnits({ currentUnit: savedUnit });
      render(<UnitsTab property={property} />);
      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      expect(baseHookState.setCurrentUnit).toHaveBeenCalledWith(null);
    });

    it("asks before closing a unit with unsaved changes, then closes on discard", () => {
      withUnits({ currentUnit: savedUnit, hasUnsavedChanges: true });
      render(<UnitsTab property={property} />);
      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      expect(baseHookState.setCurrentUnit).not.toHaveBeenCalled();
      expect(screen.getByText("Unsaved Changes")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Discard Changes" }));
      expect(baseHookState.setCurrentUnit).toHaveBeenCalledWith(null);
    });

    // Regression: it checked `unitForm.isValid` without calling it, so it was never disabled
    it("blocks Save & Switch for an invalid unit and says why", () => {
      withUnits({
        currentUnit: savedUnit,
        hasUnsavedChanges: true,
        validateUnit: jest.fn(() => ({
          isValid: false,
          errors: ["fees.rentAmount: Rent must be greater than 0"],
        })),
      });
      render(<UnitsTab property={property} />);
      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      expect(
        screen.getByRole("button", { name: "Save & Switch" })
      ).toBeDisabled();
      expect(
        screen.getByText(/Rent must be greater than 0/)
      ).toBeInTheDocument();
    });

    it("allows Save & Switch for a valid unit", () => {
      withUnits({ currentUnit: savedUnit, hasUnsavedChanges: true });
      render(<UnitsTab property={property} />);
      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      expect(
        screen.getByRole("button", { name: "Save & Switch" })
      ).not.toBeDisabled();
    });
  });

  describe("units list", () => {
    it("lists every unit and prompts to pick one when none is selected", () => {
      withUnits();
      render(<UnitsTab property={property} />);

      expect(within(list()).getByText("101")).toBeInTheDocument();
      expect(within(list()).getByText("102")).toBeInTheDocument();
      expect(screen.getByText("Select a unit to edit")).toBeInTheDocument();
      expect(screen.queryByText("No units found")).not.toBeInTheDocument();
    });

    it("labels each unit's status instead of relying on colour", () => {
      withUnits({
        validateUnit: jest.fn((unit) => ({
          isValid: unit.puid !== "u2",
          errors: [],
        })),
      });
      render(<UnitsTab property={property} />);

      const [draftItem, savedItem] = within(list()).getAllByRole("button", {
        name: /10[12]/,
      });
      expect(within(draftItem).getByText("New")).toBeInTheDocument();
      expect(within(savedItem).getByText("Needs fixing")).toBeInTheDocument();
    });

    it("summarises type, bedrooms and bathrooms", () => {
      withUnits();
      render(<UnitsTab property={property} />);

      expect(
        within(list()).getByText("Residential · 3 bd · 2 ba")
      ).toBeInTheDocument();
    });

    it("selects a unit when it's clicked", () => {
      withUnits();
      render(<UnitsTab property={property} />);
      fireEvent.click(within(list()).getByText("102"));

      expect(baseHookState.handleUnitSelect).toHaveBeenCalledWith(savedUnit);
    });

    it("flags a unit whose staff changes are waiting for approval", () => {
      withUnits({ currentUnit: { ...savedUnit, approvalStatus: "pending" } });
      render(<UnitsTab property={property} />);

      expect(screen.getByText("Pending approval")).toBeInTheDocument();
    });

    it("does not flag a unit without pending changes", () => {
      withUnits({ currentUnit: savedUnit });
      render(<UnitsTab property={property} />);

      expect(screen.queryByText("Pending approval")).not.toBeInTheDocument();
    });

    it("asks before switching away from unsaved changes", () => {
      withUnits({ currentUnit: draftUnit, hasUnsavedChanges: true });
      render(<UnitsTab property={property} />);
      fireEvent.click(within(list()).getByText("102"));

      expect(baseHookState.handleUnitSelect).not.toHaveBeenCalled();
      expect(screen.getByText("Unsaved Changes")).toBeInTheDocument();
    });

    it("shows the numbering scheme in the list instead of behind an icon", () => {
      withUnits();
      render(<UnitsTab property={property} />);

      expect(within(list()).getByText("Numbering")).toBeInTheDocument();
    });

    it("loads more units when there are further pages", () => {
      withUnits({ hasNextPage: true });
      render(<UnitsTab property={property} />);
      fireEvent.click(
        within(list()).getByRole("button", { name: "Load more" })
      );

      expect(baseHookState.handleLoadMore).toHaveBeenCalled();
    });
  });

  describe("editing a draft unit", () => {
    beforeEach(() => withUnits({ currentUnit: draftUnit }));

    it("titles the editor and shows the field sections", () => {
      render(<UnitsTab property={property} />);

      expect(
        screen.getByRole("heading", { name: "Unit 101" })
      ).toBeInTheDocument();
      expect(screen.getByText("Details")).toBeInTheDocument();
      expect(screen.getByText("Rent & fees")).toBeInTheDocument();
      expect(screen.getByTestId("unit-basic")).toBeInTheDocument();
    });

    it("offers Discard draft (not Delete) and discards locally", () => {
      render(<UnitsTab property={property} />);

      expect(
        screen.queryByRole("button", { name: "Delete" })
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Discard draft" }));

      expect(baseHookState.handleRemoveUnit).toHaveBeenCalledWith("u1");
    });

    it("says how many drafts Save will create", () => {
      withUnits({ currentUnit: draftUnit, newUnits: [draftUnit, savedUnit] });
      render(<UnitsTab property={property} />);
      fireEvent.click(screen.getByRole("button", { name: "Save 1 new unit" }));

      expect(baseHookState.handleSubmit).toHaveBeenCalledWith();
    });

    it("duplicates the unit", () => {
      render(<UnitsTab property={property} />);
      fireEvent.click(screen.getByRole("button", { name: "Duplicate" }));

      expect(baseHookState.handleCopyUnit).toHaveBeenCalled();
    });

    it("disables Duplicate when no more units can be added", () => {
      withUnits({ currentUnit: draftUnit, canAddUnit: false });
      render(
        <UnitsTab property={{ unitInfo: { canAddUnit: false } } as any} />
      );

      expect(screen.getByRole("button", { name: "Duplicate" })).toBeDisabled();
    });

    it("never shows the development debug line", () => {
      render(<UnitsTab property={property} />);

      expect(screen.queryByText(/Mode:/)).not.toBeInTheDocument();
    });
  });

  describe("editing a saved unit", () => {
    beforeEach(() => withUnits({ currentUnit: savedUnit, isEditMode: true }));

    it("saves changes to the current unit", () => {
      render(<UnitsTab property={property} />);
      fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

      expect(baseHookState.handleSubmit).toHaveBeenCalledWith(
        baseHookState.unitForm.values
      );
      expect(
        screen.queryByRole("button", { name: "Discard draft" })
      ).not.toBeInTheDocument();
    });

    it("confirms before permanently deleting", () => {
      render(<UnitsTab property={property} />);
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));

      expect(screen.getByText(/permanently delete unit/i)).toBeInTheDocument();
      expect(baseHookState.handleDeleteUnit).not.toHaveBeenCalled();
    });
  });
});

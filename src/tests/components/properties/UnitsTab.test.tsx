import React from "react";
import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { UnitsTab } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab";

const mockHandleAddAnotherUnit = jest.fn();
const mockShowUpgradeModal = jest.fn();
const mockCanCreate = jest.fn();
let mockHookState: Record<string, unknown> = {};

jest.mock(
  "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab/hook",
  () => ({ useUnitForm: () => mockHookState })
);

jest.mock(
  "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab/view",
  () => ({
    UnitNavigation: () => <div data-testid="unit-navigation" />,
    UnitBasicInfo: () => <div data-testid="unit-basic" />,
    UnitFinancialInfo: () => <div data-testid="unit-financial" />,
    UnitUtilities: () => <div data-testid="unit-utilities" />,
    UnitActions: () => <div data-testid="unit-actions" />,
  })
);

jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({
    canCreate: mockCanCreate,
    showUpgradeModal: mockShowUpgradeModal,
  }),
}));

const baseHookState = {
  unitForm: { values: { units: [] }, errors: {}, isTouched: jest.fn() },
  isVisible: jest.fn(() => true),
  formConfig: {},
  customPrefix: "",
  isSubmitting: false,
  isDeleting: false,
  canAddUnit: true,
  currentUnit: null,
  validateUnit: jest.fn(() => ({ isValid: true, errors: [] })),
  handleSubmit: jest.fn(),
  handleOnChange: jest.fn(),
  handleCopyUnit: jest.fn(),
  unitNumberingScheme: "sequential",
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
  totalUnitsCreated: 0,
  newUnits: [],
  hasUnsavedChanges: false,
  propertyManagers: [],
};

const property = { unitInfo: { canAddUnit: true } } as any;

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

  describe("with units", () => {
    it("shows navigation instead of the empty state when units exist but none is selected", () => {
      mockHookState = {
        ...baseHookState,
        allUnits: [{ puid: "u1", unitNumber: "101" }],
      };
      render(<UnitsTab property={property} />);

      expect(screen.getByTestId("unit-navigation")).toBeInTheDocument();
      expect(screen.queryByText("No units found")).not.toBeInTheDocument();
    });

    it("hides the debug bar outside development", () => {
      mockHookState = {
        ...baseHookState,
        currentUnit: { puid: "u1", unitNumber: "101" },
        allUnits: [{ puid: "u1", unitNumber: "101" }],
      };
      render(<UnitsTab property={property} />);

      expect(screen.getByTestId("unit-basic")).toBeInTheDocument();
      expect(screen.queryByText(/Mode:/)).not.toBeInTheDocument();
    });
  });
});

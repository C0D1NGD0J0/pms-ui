import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import {
  OwnershipTypeSelector,
  OwnershipType,
} from "@app/(protectedRoutes)/properties/[cuid]/components/OwnershipTypeSelector";

describe("OwnershipTypeSelector", () => {
  const mockOnSelect = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("unselected state", () => {
    it("calls onSelect when a card is clicked", () => {
      render(<OwnershipTypeSelector selected={null} onSelect={mockOnSelect} />);

      fireEvent.click(screen.getByText("Company Owned"));
      expect(mockOnSelect).toHaveBeenCalledWith("company_owned");
    });

    it("supports keyboard selection with Enter", () => {
      render(<OwnershipTypeSelector selected={null} onSelect={mockOnSelect} />);

      const card = screen.getByText("Self Owned").closest("[role='button']")!;
      fireEvent.keyDown(card, { key: "Enter" });
      expect(mockOnSelect).toHaveBeenCalledWith("self_owned");
    });

    it("supports keyboard selection with Space", () => {
      render(<OwnershipTypeSelector selected={null} onSelect={mockOnSelect} />);

      const card = screen
        .getByText("Company Owned")
        .closest("[role='button']")!;
      fireEvent.keyDown(card, { key: " " });
      expect(mockOnSelect).toHaveBeenCalledWith("company_owned");
    });
  });

  describe("selected state (collapsed summary)", () => {
    it("shows the selected type label", () => {
      render(
        <OwnershipTypeSelector
          selected={"company_owned" as OwnershipType}
          onSelect={mockOnSelect}
        />
      );

      expect(screen.getByText("Company Owned")).toBeInTheDocument();
    });

    it("calls onSelect(null) when Change is clicked to deselect", () => {
      render(
        <OwnershipTypeSelector
          selected={"self_owned" as OwnershipType}
          onSelect={mockOnSelect}
        />
      );

      fireEvent.click(screen.getByText("Change"));
      expect(mockOnSelect).toHaveBeenCalledWith(null);
    });

    it("does not show the selection grid when collapsed", () => {
      render(
        <OwnershipTypeSelector
          selected={"company_owned" as OwnershipType}
          onSelect={mockOnSelect}
        />
      );

      expect(
        screen.queryByText("How is this property owned?")
      ).not.toBeInTheDocument();
    });
  });
});

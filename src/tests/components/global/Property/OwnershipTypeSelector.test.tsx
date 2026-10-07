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
    it("renders the selection title", () => {
      render(<OwnershipTypeSelector selected={null} onSelect={mockOnSelect} />);

      expect(
        screen.getByText("How is this property owned?")
      ).toBeInTheDocument();
    });

    it("renders three ownership type cards", () => {
      render(<OwnershipTypeSelector selected={null} onSelect={mockOnSelect} />);

      expect(screen.getByText("Company Owned")).toBeInTheDocument();
      expect(screen.getByText("External Owner")).toBeInTheDocument();
      expect(screen.getByText("Self Owned")).toBeInTheDocument();
    });

    it("shows verification requirements per type", () => {
      render(<OwnershipTypeSelector selected={null} onSelect={mockOnSelect} />);

      expect(
        screen.getByText("Deed or title document required")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Authorization letter required")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Proof of ownership required")
      ).toBeInTheDocument();
    });

    it("calls onSelect when a card is clicked", () => {
      render(<OwnershipTypeSelector selected={null} onSelect={mockOnSelect} />);

      fireEvent.click(screen.getByText("Company Owned"));
      expect(mockOnSelect).toHaveBeenCalledWith("company_owned");
    });

    it("calls onSelect with external_owner when that card is clicked", () => {
      render(<OwnershipTypeSelector selected={null} onSelect={mockOnSelect} />);

      fireEvent.click(screen.getByText("External Owner"));
      expect(mockOnSelect).toHaveBeenCalledWith("external_owner");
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

    it("tags tiles with a domain accent instead of a user role", () => {
      render(<OwnershipTypeSelector selected={null} onSelect={mockOnSelect} />);

      const card = screen
        .getByText("Company Owned")
        .closest("[role='button']")!;
      expect(card).toHaveAttribute("data-accent", "brand");
      expect(card).not.toHaveAttribute("data-role");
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

    it("shows a Change button", () => {
      render(
        <OwnershipTypeSelector
          selected={"external_owner" as OwnershipType}
          onSelect={mockOnSelect}
        />
      );

      expect(screen.getByText("Change")).toBeInTheDocument();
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

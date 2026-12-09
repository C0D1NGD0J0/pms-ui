import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { Checkbox } from "@components/FormElements/Checkbox";

describe("Checkbox Component", () => {
  const defaultProps = {
    id: "test-checkbox",
    name: "test-checkbox",
    checked: false,
    onChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("handles checked state", () => {
    const { rerender } = render(<Checkbox {...defaultProps} checked={false} />);
    expect(screen.getByRole("checkbox")).not.toBeChecked();

    rerender(<Checkbox {...defaultProps} checked={true} />);
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("handles onChange events", () => {
    const mockOnChange = jest.fn();
    render(<Checkbox {...defaultProps} onChange={mockOnChange} />);

    fireEvent.click(screen.getByRole("checkbox"));
    expect(mockOnChange).toHaveBeenCalledTimes(1);
  });

  it("clicking label toggles checkbox", () => {
    const mockOnChange = jest.fn();
    render(
      <Checkbox {...defaultProps} onChange={mockOnChange} label="Click me" />
    );

    fireEvent.click(screen.getByText("Click me"));
    expect(mockOnChange).toHaveBeenCalledTimes(1);
  });
});

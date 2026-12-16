import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { FormRadio } from "@components/FormElements/FormRadio";

describe("FormRadio Component", () => {
  const defaultProps = {
    id: "test-radio",
    name: "test-group",
    value: "option1",
    checked: false,
    onChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("handles checked state", () => {
    const { rerender } = render(
      <FormRadio {...defaultProps} checked={false} />
    );
    expect(screen.getByRole("radio")).not.toBeChecked();

    rerender(<FormRadio {...defaultProps} checked={true} />);
    expect(screen.getByRole("radio")).toBeChecked();
  });

  it("handles onChange events", () => {
    const mockOnChange = jest.fn();
    render(<FormRadio {...defaultProps} onChange={mockOnChange} />);

    fireEvent.click(screen.getByRole("radio"));
    expect(mockOnChange).toHaveBeenCalledTimes(1);
  });

  it("clicking label selects radio", () => {
    const mockOnChange = jest.fn();
    render(
      <FormRadio {...defaultProps} onChange={mockOnChange} label="Click me" />
    );

    fireEvent.click(screen.getByText("Click me"));
    expect(mockOnChange).toHaveBeenCalledTimes(1);
  });
});

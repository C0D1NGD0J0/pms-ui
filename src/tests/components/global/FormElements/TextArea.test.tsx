import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { TextArea } from "@components/FormElements/TextArea";

describe("Textarea Component", () => {
  const defaultProps = {
    id: "test-textarea",
    name: "test-textarea",
    value: "",
    onChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("handles onChange events", () => {
    const mockOnChange = jest.fn();
    render(<TextArea {...defaultProps} onChange={mockOnChange} />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "new content" },
    });
    expect(mockOnChange).toHaveBeenCalledTimes(1);
  });

  it("handles onBlur events and sets touched state", () => {
    const mockOnBlur = jest.fn();
    render(<TextArea {...defaultProps} onBlur={mockOnBlur} />);

    const textarea = screen.getByRole("textbox");
    expect(textarea).toHaveClass("untouched");

    fireEvent.blur(textarea);
    expect(mockOnBlur).toHaveBeenCalledTimes(1);
    expect(textarea).toHaveClass("touched");
  });

  it("sets aria-invalid when touched and required", () => {
    render(<TextArea {...defaultProps} required />);

    const textarea = screen.getByRole("textbox");
    expect(textarea).toHaveAttribute("aria-invalid", "false");

    fireEvent.blur(textarea);
    expect(textarea).toHaveAttribute("aria-invalid", "true");
  });
});

import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { FormInput } from "@components/FormElements/FormInput";

describe("FormInput Component", () => {
  it("handles onChange events", () => {
    const mockOnChange = jest.fn();
    render(<FormInput name="test" onChange={mockOnChange} />);

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "new value" } });

    expect(mockOnChange).toHaveBeenCalledTimes(1);
  });

  it("handles onBlur events", () => {
    const mockOnBlur = jest.fn();
    render(<FormInput name="test" onBlur={mockOnBlur} />);

    fireEvent.blur(screen.getByRole("textbox"));
    expect(mockOnBlur).toHaveBeenCalledTimes(1);
  });

  it("sets aria-invalid when touched and required", () => {
    render(<FormInput name="test" required />);

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("aria-invalid", "false");

    fireEvent.blur(input);
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("forwards ref correctly", () => {
    const ref = { current: null };
    render(<FormInput name="test" ref={ref} />);

    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });
});

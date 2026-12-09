import { render } from "@tests/utils/test-utils";
import { Button } from "@components/FormElements/Button";
import { fireEvent, screen } from "@testing-library/react";

describe("Button Component", () => {
  it("handles click events", () => {
    const mockOnClick = jest.fn();
    render(<Button label="Click me" onClick={mockOnClick} />);

    fireEvent.click(screen.getByRole("button"));
    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  it("renders loading state with text", () => {
    render(<Button label="Submit" loading loadingText="Submitting..." />);

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveClass("btn-loading");
    expect(screen.getByText("Submitting...")).toBeInTheDocument();
  });

  it("omits an empty aria-label for icon-only buttons without a name", () => {
    render(<Button label="" />);

    expect(screen.getByRole("button")).not.toHaveAttribute("aria-label");
  });

  it("prevents interaction when disabled", () => {
    const mockOnClick = jest.fn();
    render(<Button label="Disabled" onClick={mockOnClick} disabled />);

    fireEvent.click(screen.getByRole("button"));
    expect(mockOnClick).not.toHaveBeenCalled();
  });
});

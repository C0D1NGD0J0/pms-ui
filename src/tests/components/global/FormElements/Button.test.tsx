import React from "react";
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

  it("renders a plain variant without the .btn styles and shows its children", () => {
    render(
      <Button variant="plain" className="chip" aria-pressed={true}>
        <span>Morning</span>
      </Button>
    );

    const button = screen.getByRole("button", { name: "Morning" });
    expect(button).toHaveClass("chip");
    expect(button).not.toHaveClass("btn");
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAttribute("type", "button");
  });

  it("forwards native attributes, the ref and the click event", () => {
    const ref = React.createRef<HTMLButtonElement>();
    const handleClick = jest.fn((event: React.MouseEvent) => event.type);
    const handleKeyDown = jest.fn();
    render(
      <Button
        ref={ref}
        label="Open"
        tabIndex={-1}
        data-testid="open-btn"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      />
    );

    const button = screen.getByTestId("open-btn");
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute("tabindex", "-1");
    fireEvent.click(button);
    fireEvent.keyDown(button, { key: "Enter" });
    expect(handleClick.mock.results[0].value).toBe("click");
    expect(handleKeyDown).toHaveBeenCalledTimes(1);
  });

  it("prevents interaction when disabled", () => {
    const mockOnClick = jest.fn();
    render(<Button label="Disabled" onClick={mockOnClick} disabled />);

    fireEvent.click(screen.getByRole("button"));
    expect(mockOnClick).not.toHaveBeenCalled();
  });
});

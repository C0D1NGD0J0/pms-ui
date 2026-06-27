import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { BottomSheet } from "@components/Layouts/BottomSheet";

describe("BottomSheet Component", () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders children when open", () => {
    render(
      <BottomSheet isOpen={true} onClose={mockOnClose}>
        <p>Sheet content</p>
      </BottomSheet>,
    );

    expect(screen.getByText("Sheet content")).toBeInTheDocument();
  });

  it("does not render when closed", () => {
    render(
      <BottomSheet isOpen={false} onClose={mockOnClose}>
        <p>Sheet content</p>
      </BottomSheet>,
    );

    expect(screen.queryByText("Sheet content")).not.toBeInTheDocument();
  });

  it("calls onClose when overlay clicked", () => {
    const { container } = render(
      <BottomSheet isOpen={true} onClose={mockOnClose}>
        <p>Sheet content</p>
      </BottomSheet>,
    );

    const overlay = container.querySelector(".bottom-sheet__overlay");
    fireEvent.click(overlay!);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("does not call onClose when sheet body clicked", () => {
    render(
      <BottomSheet isOpen={true} onClose={mockOnClose}>
        <p>Sheet content</p>
      </BottomSheet>,
    );

    const dialog = screen.getByRole("dialog");
    fireEvent.click(dialog);

    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it("calls onClose on Escape key", () => {
    render(
      <BottomSheet isOpen={true} onClose={mockOnClose}>
        <p>Sheet content</p>
      </BottomSheet>,
    );

    fireEvent.keyDown(document, { key: "Escape" });

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("shows title when provided", () => {
    render(
      <BottomSheet isOpen={true} onClose={mockOnClose} title="My Title">
        <p>Sheet content</p>
      </BottomSheet>,
    );

    expect(screen.getByText("My Title")).toBeInTheDocument();
  });

  it("does not show title when not provided", () => {
    const { container } = render(
      <BottomSheet isOpen={true} onClose={mockOnClose}>
        <p>Sheet content</p>
      </BottomSheet>,
    );

    expect(
      container.querySelector(".bottom-sheet__title"),
    ).not.toBeInTheDocument();
  });

  it("has correct accessibility attributes", () => {
    render(
      <BottomSheet isOpen={true} onClose={mockOnClose} title="Accessible Sheet">
        <p>Content</p>
      </BottomSheet>,
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-label", "Accessible Sheet");
  });

  it("uses fallback aria-label when no title provided", () => {
    render(
      <BottomSheet isOpen={true} onClose={mockOnClose}>
        <p>Content</p>
      </BottomSheet>,
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-label", "Menu");
  });

  it("locks body scroll when open", () => {
    render(
      <BottomSheet isOpen={true} onClose={mockOnClose}>
        <p>Content</p>
      </BottomSheet>,
    );

    expect(document.body.style.overflow).toBe("hidden");
  });

  it("restores body scroll on unmount", () => {
    const { unmount } = render(
      <BottomSheet isOpen={true} onClose={mockOnClose}>
        <p>Content</p>
      </BottomSheet>,
    );

    unmount();

    expect(document.body.style.overflow).toBe("");
  });
});

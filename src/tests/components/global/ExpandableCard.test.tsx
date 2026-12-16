import { ExpandableCard } from "@components/ExpandableCard";
import { fireEvent, render, screen } from "@testing-library/react";

describe("ExpandableCard Component", () => {
  it("toggles between collapsed and expanded states", () => {
    const { container } = render(
      <ExpandableCard collapsedHeight={100}>
        <div style={{ height: "300px" }}>Tall Content</div>
      </ExpandableCard>
    );

    const toggleButton = screen.getByRole("button", { name: "Expand" });
    const card = container.querySelector(".expandable-card");

    // Initially collapsed - CSS custom property set to collapsedHeight
    expect(card).toHaveStyle({ "--expandable-card-max-height": "100px" });
    expect(document.querySelector(".bx-show")).toBeInTheDocument();

    // Click to expand
    fireEvent.click(toggleButton);

    // Should expand
    expect(toggleButton).toHaveAttribute("aria-label", "Collapse");
    expect(document.querySelector(".bx-hide")).toBeInTheDocument();
  });

  it("hides fade overlay when expanded", () => {
    const { container } = render(
      <ExpandableCard>
        <div>Content</div>
      </ExpandableCard>
    );

    const toggleButton = screen.getByRole("button", { name: "Expand" });

    // Click to expand
    fireEvent.click(toggleButton);

    // Fade should be hidden
    const fade = container.querySelector(".expandable-card__fade");
    expect(fade).not.toBeInTheDocument();
  });

  it("prevents event bubbling on toggle click", () => {
    const parentClickHandler = jest.fn();

    render(
      <div onClick={parentClickHandler}>
        <ExpandableCard>
          <div>Content</div>
        </ExpandableCard>
      </div>
    );

    const toggleButton = screen.getByRole("button");
    fireEvent.click(toggleButton);

    // Parent click should not be called
    expect(parentClickHandler).not.toHaveBeenCalled();
  });
});

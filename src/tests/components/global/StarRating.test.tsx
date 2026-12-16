import React from "react";
import { StarRating } from "@components/FormElements/StarRating";
import { fireEvent, render, screen } from "@testing-library/react";

describe("StarRating", () => {
  describe("read-only mode", () => {
    it("marks correct number of stars as active", () => {
      const { container } = render(<StarRating value={4} readOnly />);
      const active = container.querySelectorAll(".star-rating__star--active");
      expect(active).toHaveLength(4);
    });

    it("respects custom max", () => {
      const { container } = render(<StarRating value={2} readOnly max={3} />);
      const stars = container.querySelectorAll(".star-rating__star");
      expect(stars).toHaveLength(3);
    });

    it("renders no buttons", () => {
      render(<StarRating value={3} readOnly />);
      expect(screen.queryAllByRole("button")).toHaveLength(0);
    });
  });

  describe("interactive mode", () => {
    it("calls onChange with clicked star value", () => {
      const onChange = jest.fn();
      render(<StarRating value={0} onChange={onChange} />);
      fireEvent.click(screen.getByRole("button", { name: /rate 3 star/i }));
      expect(onChange).toHaveBeenCalledWith(3);
    });

    it("disables all buttons when disabled prop is set", () => {
      render(<StarRating value={0} onChange={jest.fn()} disabled />);
      const buttons = screen.getAllByRole("button", { name: /rate \d star/i });
      buttons.forEach((btn) => expect(btn).toBeDisabled());
    });

    it("does not show label by default", () => {
      render(<StarRating value={5} onChange={jest.fn()} />);
      expect(screen.queryByText("Excellent")).not.toBeInTheDocument();
    });

    it("shows correct labels for each rating value", () => {
      const labels: Record<number, string> = {
        1: "Poor",
        2: "Fair",
        3: "Good",
        4: "Great",
        5: "Excellent",
      };
      Object.entries(labels).forEach(([value, label]) => {
        const { unmount } = render(
          <StarRating value={Number(value)} onChange={jest.fn()} showLabel />
        );
        expect(screen.getByText(label)).toBeInTheDocument();
        unmount();
      });
    });
  });
});

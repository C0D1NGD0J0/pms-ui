import React from "react";
import { StarRating } from "@components/FormElements/StarRating";
import { fireEvent, render, screen } from "@testing-library/react";

describe("StarRating", () => {
  describe("read-only mode", () => {
    it("renders 5 star icons", () => {
      const { container } = render(<StarRating value={3} readOnly />);
      const stars = container.querySelectorAll(".star-rating__star");
      expect(stars).toHaveLength(5);
    });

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

    it("has accessible role and label", () => {
      render(<StarRating value={5} readOnly />);
      const el = screen.getByRole("img", { name: /rated 5 out of 5/i });
      expect(el).toBeInTheDocument();
    });

    it("uses custom ariaLabel when provided", () => {
      render(<StarRating value={3} readOnly ariaLabel="Vendor rating" />);
      expect(
        screen.getByRole("img", { name: "Vendor rating" })
      ).toBeInTheDocument();
    });

    it("renders no buttons", () => {
      render(<StarRating value={3} readOnly />);
      expect(screen.queryAllByRole("button")).toHaveLength(0);
    });
  });

  describe("interactive mode", () => {
    it("renders 5 star buttons", () => {
      render(<StarRating value={0} onChange={jest.fn()} />);
      const buttons = screen.getAllByRole("button", { name: /rate \d star/i });
      expect(buttons).toHaveLength(5);
    });

    it("calls onChange with clicked star value", () => {
      const onChange = jest.fn();
      render(<StarRating value={0} onChange={onChange} />);
      fireEvent.click(screen.getByRole("button", { name: /rate 3 star/i }));
      expect(onChange).toHaveBeenCalledWith(3);
    });

    it("marks correct stars as active based on value", () => {
      const { container } = render(
        <StarRating value={2} onChange={jest.fn()} />
      );
      const active = container.querySelectorAll(".star-rating__star--active");
      expect(active).toHaveLength(2);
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

    it("shows label when showLabel is true and value is set", () => {
      render(<StarRating value={5} onChange={jest.fn()} showLabel />);
      expect(screen.getByText("Excellent")).toBeInTheDocument();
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

    it("applies --interactive modifier class", () => {
      const { container } = render(
        <StarRating value={0} onChange={jest.fn()} />
      );
      expect(container.firstChild).toHaveClass("star-rating--interactive");
    });
  });

  describe("size modifier", () => {
    it("applies sm class", () => {
      const { container } = render(<StarRating value={0} readOnly size="sm" />);
      expect(container.firstChild).toHaveClass("star-rating--sm");
    });

    it("applies lg class", () => {
      const { container } = render(<StarRating value={0} readOnly size="lg" />);
      expect(container.firstChild).toHaveClass("star-rating--lg");
    });

    it("defaults to md", () => {
      const { container } = render(<StarRating value={0} readOnly />);
      expect(container.firstChild).toHaveClass("star-rating--md");
    });
  });
});

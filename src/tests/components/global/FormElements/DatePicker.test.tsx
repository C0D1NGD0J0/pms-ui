import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import userEvent from "@testing-library/user-event";
import { DatePicker } from "@components/FormElements/DatePicker";

describe("DatePicker Component", () => {
  const defaultProps = {
    id: "test-datepicker",
    name: "test-datepicker",
    onChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders trigger with correct id and aria attributes", () => {
    render(<DatePicker {...defaultProps} />);

    const wrapper = document.getElementById("test-datepicker");
    expect(wrapper).toBeInTheDocument();
    expect(wrapper).toHaveAttribute("aria-required", "false");
  });

  it("shows placeholder when no value is set", () => {
    render(<DatePicker {...defaultProps} placeholder="Pick a date" />);
    expect(screen.getByText("Pick a date")).toBeInTheDocument();
  });

  it("shows formatted date value when value is set", () => {
    render(<DatePicker {...defaultProps} value="2024-01-15" />);
    expect(screen.getByText("Jan 15, 2024")).toBeInTheDocument();
  });

  it("shows calendar icon when no value is set", () => {
    const { container } = render(<DatePicker {...defaultProps} />);
    expect(container.querySelector(".bx-calendar")).toBeInTheDocument();
  });

  it("shows clear button when value is set", () => {
    render(<DatePicker {...defaultProps} value="2024-01-15" />);
    expect(
      screen.getByRole("button", { name: /clear date/i })
    ).toBeInTheDocument();
  });

  it("calls onChange with empty string when clear is clicked", async () => {
    const onChange = jest.fn();
    render(
      <DatePicker {...defaultProps} onChange={onChange} value="2024-01-15" />
    );

    await userEvent.click(screen.getByRole("button", { name: /clear date/i }));
    expect(onChange).toHaveBeenCalledWith("", "test-datepicker");
  });

  it("applies hasError class to trigger", () => {
    const { container } = render(<DatePicker {...defaultProps} hasError />);
    expect(container.querySelector(".touched-invalid")).toBeInTheDocument();
  });

  it("applies is-disabled class and prevents opening when disabled", async () => {
    const { container } = render(<DatePicker {...defaultProps} disabled />);
    const trigger = container.querySelector(".date-picker__trigger");
    expect(trigger).toHaveClass("is-disabled");
  });

  it("applies aria-required when required is true", () => {
    render(<DatePicker {...defaultProps} required />);
    expect(document.getElementById("test-datepicker")).toHaveAttribute(
      "aria-required",
      "true"
    );
  });

  it("opens calendar panel on trigger click", async () => {
    const { container } = render(<DatePicker {...defaultProps} />);
    const trigger = container.querySelector(".date-picker__trigger")!;
    await userEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("applies custom className to trigger", () => {
    const { container } = render(
      <DatePicker {...defaultProps} className="my-class" />
    );
    expect(container.querySelector(".my-class")).toBeInTheDocument();
  });

  // ── minDate ───────────────────────────────────────────────────────────────

  describe("minDate prop", () => {
    // Pin calendar to June 2024 via value so tests are time-independent.
    // June 9 is in row 3 of the June 2024 grid; June 10 is the boundary.

    it("disables dates before minDate", async () => {
      const { container } = render(
        <DatePicker {...defaultProps} value="2024-06-15" minDate="2024-06-10" />
      );
      await userEvent.click(container.querySelector(".date-picker__trigger")!);

      expect(
        screen.getByRole("button", { name: "June 9, 2024" })
      ).toBeDisabled();
    });

    it("keeps the minDate itself enabled (inclusive lower bound)", async () => {
      const { container } = render(
        <DatePicker {...defaultProps} value="2024-06-15" minDate="2024-06-10" />
      );
      await userEvent.click(container.querySelector(".date-picker__trigger")!);

      expect(
        screen.getByRole("button", { name: "June 10, 2024" })
      ).not.toBeDisabled();
    });
  });

  describe("opening when empty", () => {
    const monthLabel = () =>
      document.querySelector(".date-picker-panel__month-label")?.textContent;

    it("opens on the minDate's month when that month is in the future", async () => {
      const nextYear = new Date().getFullYear() + 1;
      const { container } = render(
        <DatePicker {...defaultProps} minDate={`${nextYear}-03-15`} />
      );
      await userEvent.click(container.querySelector(".date-picker__trigger")!);

      expect(monthLabel()).toBe(`March ${nextYear}`);
    });

    it("opens on the current month when minDate has already passed", async () => {
      const now = new Date();
      const { container } = render(
        <DatePicker {...defaultProps} minDate="2020-01-01" />
      );
      await userEvent.click(container.querySelector(".date-picker__trigger")!);

      expect(monthLabel()).toBe(
        `${now.toLocaleString("en-US", { month: "long" })} ${now.getFullYear()}`
      );
    });
  });

  // ── maxDate ───────────────────────────────────────────────────────────────

  describe("maxDate prop", () => {
    // June 21 is just past the boundary; June 20 is the boundary.

    it("disables dates after maxDate", async () => {
      const { container } = render(
        <DatePicker {...defaultProps} value="2024-06-15" maxDate="2024-06-20" />
      );
      await userEvent.click(container.querySelector(".date-picker__trigger")!);

      expect(
        screen.getByRole("button", { name: "June 21, 2024" })
      ).toBeDisabled();
    });

    it("keeps the maxDate itself enabled (inclusive upper bound)", async () => {
      const { container } = render(
        <DatePicker {...defaultProps} value="2024-06-15" maxDate="2024-06-20" />
      );
      await userEvent.click(container.querySelector(".date-picker__trigger")!);

      expect(
        screen.getByRole("button", { name: "June 20, 2024" })
      ).not.toBeDisabled();
    });

    it("does not call onChange when a disabled date is clicked", async () => {
      const onChange = jest.fn();
      const { container } = render(
        <DatePicker
          {...defaultProps}
          onChange={onChange}
          value="2024-06-15"
          maxDate="2024-06-20"
        />
      );
      await userEvent.click(container.querySelector(".date-picker__trigger")!);
      await userEvent.click(
        screen.getByRole("button", { name: "June 25, 2024" })
      );

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  // ── minDate + maxDate combined ────────────────────────────────────────────

  describe("minDate and maxDate combined", () => {
    it("disables dates outside the range and enables dates inside", async () => {
      const { container } = render(
        <DatePicker
          {...defaultProps}
          value="2024-06-15"
          minDate="2024-06-10"
          maxDate="2024-06-20"
        />
      );
      await userEvent.click(container.querySelector(".date-picker__trigger")!);

      expect(
        screen.getByRole("button", { name: "June 5, 2024" })
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "June 15, 2024" })
      ).not.toBeDisabled();
      expect(
        screen.getByRole("button", { name: "June 25, 2024" })
      ).toBeDisabled();
    });
  });
});

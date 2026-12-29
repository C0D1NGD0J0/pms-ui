import React from "react";
import "@testing-library/jest-dom";
import { addDays, format } from "date-fns";
import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import {
  RejectVerificationModal,
  GrantGracePeriodModal,
  VerifyPropertyModal,
} from "@app/(protectedRoutes)/properties/[cuid]/[pid]/components";

// The DatePicker is a custom div-based picker; stand it in with a plain input
// that reports its picked value through the DatePicker onChange(value) contract
jest.mock("@components/FormElements", () => {
  const actual = jest.requireActual("@components/FormElements");
  return {
    ...actual,
    DatePicker: ({
      id,
      name,
      value,
      onChange,
      disabled,
      minDate,
      maxDate,
    }: any) => (
      <input
        id={id}
        name={name}
        value={value ?? ""}
        disabled={disabled}
        data-testid={`date-picker-${id}`}
        data-min-date={minDate ?? undefined}
        data-max-date={maxDate ?? undefined}
        onChange={(e) => onChange(e.target.value, name)}
      />
    ),
  };
});

describe("RejectVerificationModal", () => {
  it("needs a reason, then sends it trimmed", () => {
    const onConfirm = jest.fn();
    render(
      <RejectVerificationModal
        isOpen
        propertyName="Kensington Terrace"
        isSubmitting={false}
        onClose={jest.fn()}
        onConfirm={onConfirm}
      />
    );

    const rejectButton = screen.getByRole("button", {
      name: /reject verification/i,
    });
    expect(rejectButton).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText(/deed doesn't match/i), {
      target: { value: "  Deed names a different owner  " },
    });
    fireEvent.click(rejectButton);

    expect(onConfirm).toHaveBeenCalledWith("Deed names a different owner");
  });
});

describe("GrantGracePeriodModal", () => {
  const renderModal = (onConfirm = jest.fn()) => {
    render(
      <GrantGracePeriodModal
        isOpen
        propertyName="Kensington Terrace"
        isSubmitting={false}
        onClose={jest.fn()}
        onConfirm={onConfirm}
      />
    );
    return onConfirm;
  };

  it("defaults to 30 days out and grants through the end of the chosen day", () => {
    const onConfirm = renderModal();
    const expected = format(addDays(new Date(), 30), "yyyy-MM-dd");

    expect(screen.getByLabelText(/grace period ends/i)).toHaveValue(expected);
    fireEvent.click(
      screen.getByRole("button", { name: /grant grace period/i })
    );

    expect(onConfirm).toHaveBeenCalledWith(
      new Date(`${expected}T23:59:59`).toISOString(),
      undefined
    );
  });

  it("only offers dates from tomorrow in the DatePicker", () => {
    renderModal();
    expect(screen.getByTestId("date-picker-graceExpiresOn")).toHaveAttribute(
      "data-min-date",
      format(addDays(new Date(), 1), "yyyy-MM-dd")
    );
  });

  it("won't grant a period ending today or earlier", () => {
    renderModal();

    fireEvent.change(screen.getByLabelText(/grace period ends/i), {
      target: { value: format(new Date(), "yyyy-MM-dd") },
    });

    expect(
      screen.getByRole("button", { name: /grant grace period/i })
    ).toBeDisabled();
  });
});

describe("VerifyPropertyModal", () => {
  it("verifies with optional notes, trimmed", () => {
    const onConfirm = jest.fn();
    render(
      <VerifyPropertyModal
        isOpen
        propertyName="Kensington Terrace"
        isSubmitting={false}
        onClose={jest.fn()}
        onConfirm={onConfirm}
      />
    );

    fireEvent.change(screen.getByPlaceholderText(/deed and tax bill/i), {
      target: { value: "  Deed checked  " },
    });
    fireEvent.click(screen.getByRole("button", { name: /verify property/i }));

    expect(onConfirm).toHaveBeenCalledWith("Deed checked");
  });

  it("verifies without notes", () => {
    const onConfirm = jest.fn();
    render(
      <VerifyPropertyModal
        isOpen
        propertyName="Kensington Terrace"
        isSubmitting={false}
        onClose={jest.fn()}
        onConfirm={onConfirm}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /verify property/i }));

    expect(onConfirm).toHaveBeenCalledWith(undefined);
  });
});

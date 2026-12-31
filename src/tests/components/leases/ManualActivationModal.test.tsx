import React from "react";
import { toDateInputString } from "@utils/dateFormatter";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";
import { ManualActivationModal } from "@app/(protectedRoutes)/leases/[cuid]/components/ManualActivationModal";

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

jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: any) => node,
}));

const makePdf = (name = "signed.pdf", size?: number) => {
  const file = new File(["%PDF-1.4"], name, { type: "application/pdf" });
  if (size) Object.defineProperty(file, "size", { value: size });
  return file;
};

const renderModal = (onConfirm = jest.fn().mockResolvedValue(undefined)) => {
  const onClose = jest.fn();
  const view = render(
    <ManualActivationModal
      isOpen={true}
      onClose={onClose}
      onConfirm={onConfirm}
      tenantName="Jane Tenant"
    />
  );
  const field = (selector: string) =>
    view.container.querySelector(selector) as HTMLInputElement;
  const attach = (file: File) =>
    fireEvent.change(field('input[type="file"]'), {
      target: { files: [file] },
    });
  const submit = () =>
    fireEvent.click(screen.getByRole("button", { name: /Activate Lease/ }));
  return { ...view, onConfirm, onClose, field, attach, submit };
};

describe("ManualActivationModal", () => {
  it("defaults the signed date to today", () => {
    const { field } = renderModal();
    expect(field("#signedDate").value).toBe(toDateInputString());
  });

  it("uses the DatePicker for both dates, capping the signed date at today", () => {
    renderModal();
    expect(screen.getByTestId("date-picker-signedDate")).toHaveAttribute(
      "data-max-date",
      toDateInputString()
    );
    expect(screen.getByTestId("date-picker-moveInDate")).toBeInTheDocument();
  });

  it("requires the signed lease copy", async () => {
    const { submit, onConfirm } = renderModal();

    submit();

    expect(
      await screen.findByText("Upload the signed lease copy")
    ).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("rejects a signed date in the future", async () => {
    const { field, attach, submit, onConfirm } = renderModal();

    fireEvent.change(field("#signedDate"), {
      target: { value: "2999-01-01" },
    });
    attach(makePdf());
    submit();

    expect(
      await screen.findByText("Date signed can't be in the future")
    ).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("rejects files over 20MB", async () => {
    const { attach, submit, onConfirm } = renderModal();

    attach(makePdf("big.pdf", 21 * 1024 * 1024));
    submit();

    expect(
      await screen.findByText("The signed lease must be 20MB or smaller")
    ).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("submits the payload the API expects", async () => {
    const { field, attach, submit, onConfirm } = renderModal();
    const file = makePdf();

    fireEvent.change(field("#signedDate"), {
      target: { value: "2025-12-10" },
    });
    fireEvent.change(field("#moveInDate"), {
      target: { value: "2026-01-01" },
    });
    fireEvent.change(field("#notes"), {
      target: { value: "  Signed in person  " },
    });
    attach(file);
    submit();

    await waitFor(() =>
      expect(onConfirm).toHaveBeenCalledWith({
        signedDocument: file,
        signedDate: "2025-12-10",
        moveInDate: "2026-01-01",
        notes: "Signed in person",
      })
    );
  });

  it("stays open with its values when activation fails", async () => {
    const onConfirm = jest.fn().mockRejectedValue(new Error("422"));
    const { field, attach, submit, onClose } = renderModal(onConfirm);

    fireEvent.change(field("#notes"), { target: { value: "Paper copy" } });
    attach(makePdf());
    submit();

    await waitFor(() => expect(onConfirm).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
    expect(field("#notes").value).toBe("Paper copy");
  });
});

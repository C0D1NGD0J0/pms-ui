import React from "react";
import { renderHook, act } from "@testing-library/react";
import { useExternalLink } from "@hooks/useExternalLink";
import { fireEvent, render, screen } from "@testing-library/react";

// Mock window.open
const mockWindowOpen = jest.fn();
Object.defineProperty(window, "open", {
  value: mockWindowOpen,
  writable: true,
});

function TestComponent() {
  const { openExternal, ExternalLinkModal } = useExternalLink();
  return (
    <div>
      <button
        data-testid="open-s3"
        onClick={() => openExternal("https://s3.amazonaws.com/bucket/doc.pdf")}
      >
        Open S3
      </button>
      <button
        data-testid="open-external"
        onClick={() => openExternal("https://dashboard.stripe.com/account")}
      >
        Open Stripe
      </button>
      <button
        data-testid="open-skip"
        onClick={() =>
          openExternal("https://example.com", { skipConfirm: true })
        }
      >
        Open Skip
      </button>
      <button
        data-testid="open-blob"
        onClick={() => openExternal("blob:http://localhost/abc123")}
      >
        Open Blob
      </button>
      {ExternalLinkModal}
    </div>
  );
}

describe("useExternalLink", () => {
  beforeEach(() => {
    mockWindowOpen.mockClear();
  });

  it("auto-opens S3 URLs without confirmation (trusted domain)", () => {
    render(<TestComponent />);

    fireEvent.click(screen.getByTestId("open-s3"));

    expect(mockWindowOpen).toHaveBeenCalledWith(
      "https://s3.amazonaws.com/bucket/doc.pdf",
      "_blank",
      "noopener,noreferrer"
    );
    expect(screen.queryByText("Leaving PropertyDesk")).not.toBeInTheDocument();
  });

  it("auto-opens blob URLs without confirmation", () => {
    render(<TestComponent />);

    fireEvent.click(screen.getByTestId("open-blob"));

    expect(mockWindowOpen).toHaveBeenCalledWith(
      "blob:http://localhost/abc123",
      "_blank",
      "noopener,noreferrer"
    );
  });

  it("auto-opens when skipConfirm is true", () => {
    render(<TestComponent />);

    fireEvent.click(screen.getByTestId("open-skip"));

    expect(mockWindowOpen).toHaveBeenCalledWith(
      "https://example.com",
      "_blank",
      "noopener,noreferrer"
    );
    expect(screen.queryByText("Leaving PropertyDesk")).not.toBeInTheDocument();
  });

  it("shows confirmation modal for untrusted external URLs", () => {
    render(<TestComponent />);

    fireEvent.click(screen.getByTestId("open-external"));

    expect(mockWindowOpen).not.toHaveBeenCalled();
    expect(screen.getByText("Leaving PropertyDesk")).toBeInTheDocument();
    expect(screen.getByText("dashboard.stripe.com")).toBeInTheDocument();
  });

  it("opens URL and closes modal when user confirms", () => {
    render(<TestComponent />);

    fireEvent.click(screen.getByTestId("open-external"));
    expect(screen.getByText("Leaving PropertyDesk")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Open Link"));

    expect(mockWindowOpen).toHaveBeenCalledWith(
      "https://dashboard.stripe.com/account",
      "_blank",
      "noopener,noreferrer"
    );
    expect(screen.queryByText("Leaving PropertyDesk")).not.toBeInTheDocument();
  });

  it("closes modal without opening URL when user cancels", () => {
    render(<TestComponent />);

    fireEvent.click(screen.getByTestId("open-external"));
    expect(screen.getByText("Leaving PropertyDesk")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Cancel"));

    expect(mockWindowOpen).not.toHaveBeenCalled();
    expect(screen.queryByText("Leaving PropertyDesk")).not.toBeInTheDocument();
  });

  it("does nothing when called with empty URL", () => {
    const { result } = renderHook(() => useExternalLink());

    act(() => {
      result.current.openExternal("");
    });

    expect(mockWindowOpen).not.toHaveBeenCalled();
  });

  it("treats CloudFront URLs as trusted", () => {
    const { result } = renderHook(() => useExternalLink());

    act(() => {
      result.current.openExternal("https://d1234.cloudfront.net/file.pdf");
    });

    expect(mockWindowOpen).toHaveBeenCalled();
  });

  it("treats data: URIs as trusted", () => {
    const { result } = renderHook(() => useExternalLink());

    act(() => {
      result.current.openExternal("data:text/plain;base64,SGVsbG8=");
    });

    expect(mockWindowOpen).toHaveBeenCalled();
  });
});

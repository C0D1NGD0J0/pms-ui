import { render } from "@tests/utils/test-utils";
import { fireEvent, waitFor, screen, act } from "@testing-library/react";
import { DocumentPreview, PreviewModal } from "@components/DocumentPreview";

const BLOB_PDF_URL = "blob:http://localhost/abc-123.pdf";
const EXTERNAL_PDF_URL = "https://files.example.com/leases/lease.pdf";
const EXTERNAL_IMAGE_URL = "https://files.example.com/photos/front.JPG";

describe("DocumentPreview", () => {
  const mockOnLoad = jest.fn();
  const mockOnLoadError = jest.fn();
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    jest.clearAllMocks();
    URL.createObjectURL = jest.fn(() => "blob:http://localhost/generated");
    URL.revokeObjectURL = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  describe("image rendering", () => {
    it("detects images by url extension when type is not image", () => {
      render(
        <DocumentPreview
          type="url"
          renderMode="image"
          url={EXTERNAL_IMAGE_URL}
          title="Photo"
        />
      );

      expect(screen.getByAltText("Photo")).toHaveStyle({
        objectFit: "contain",
      });
    });

    it("uses cover fit when the url is not a known image file", () => {
      render(
        <DocumentPreview
          type="url"
          renderMode="image"
          url="https://files.example.com/render/thumbnail"
          title="Thumbnail"
        />
      );

      expect(screen.getByAltText("Thumbnail")).toHaveStyle({
        objectFit: "cover",
      });
    });

    it("calls onLoad when the image loads", async () => {
      render(
        <DocumentPreview
          type="image"
          renderMode="image"
          url={EXTERNAL_IMAGE_URL}
          onLoad={mockOnLoad}
        />
      );

      fireEvent.load(screen.getByAltText("Preview"));

      await waitFor(() => expect(mockOnLoad).toHaveBeenCalledTimes(1));
    });

    it("reports image load errors through onLoadError", () => {
      render(
        <DocumentPreview
          type="image"
          renderMode="image"
          url={EXTERNAL_IMAGE_URL}
          onLoadError={mockOnLoadError}
        />
      );

      fireEvent.error(screen.getByAltText("Preview"));

      expect(mockOnLoadError).toHaveBeenCalledWith(
        new Error("Failed to load image")
      );
      expect(screen.queryByText("PDF Preview Unavailable")).toBeNull();
    });
  });

  describe("pdf rendering", () => {
    it("renders a local pdf in a restricted sandboxed iframe", () => {
      render(
        <DocumentPreview type="pdf" renderMode="iframe" url={BLOB_PDF_URL} />
      );

      const iframe = screen.getByTitle("Document Preview");
      expect(iframe.tagName).toBe("IFRAME");
      expect(iframe).toHaveAttribute("src", BLOB_PDF_URL);
      expect(iframe).toHaveAttribute("sandbox", "allow-same-origin");
    });

    it("renders an external pdf through the Google Docs viewer", () => {
      render(
        <DocumentPreview
          type="pdf"
          renderMode="iframe"
          url={EXTERNAL_PDF_URL}
          title="Lease"
        />
      );

      expect(screen.getByTitle("Lease")).toHaveAttribute(
        "src",
        `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(
          EXTERNAL_PDF_URL
        )}`
      );
    });

    it("renders a local pdf in object mode with the pdf mime type", () => {
      const { container } = render(
        <DocumentPreview type="pdf" renderMode="object" url={BLOB_PDF_URL} />
      );

      const objectElement = container.querySelector("object");
      expect(objectElement).toHaveAttribute("data", BLOB_PDF_URL);
      expect(objectElement).toHaveAttribute("type", "application/pdf");
      expect(
        screen.getByText("This PDF cannot be displayed in your browser.")
      ).toBeInTheDocument();
    });

    it("detects pdfs by url extension case-insensitively", () => {
      const { container } = render(
        <DocumentPreview
          type="url"
          renderMode="embed"
          url="https://files.example.com/docs/REPORT.PDF"
        />
      );

      expect(container.querySelector("embed")).toHaveAttribute(
        "type",
        "application/pdf"
      );
    });

    it("omits the pdf mime type for non-pdf embeds", () => {
      const { container } = render(
        <DocumentPreview
          type="url"
          renderMode="embed"
          url="https://files.example.com/docs/notes.txt"
        />
      );

      expect(container.querySelector("embed")).not.toHaveAttribute("type");
    });

    it("falls back from iframe to embed when an external pdf url times out", () => {
      jest.useFakeTimers();

      const { container } = render(
        <DocumentPreview
          type="url"
          renderMode="iframe"
          url={EXTERNAL_PDF_URL}
          onLoadError={mockOnLoadError}
        />
      );

      expect(screen.getByTitle("Document Preview").tagName).toBe("IFRAME");

      act(() => {
        jest.advanceTimersByTime(3000);
      });

      expect(container.querySelector("iframe")).toBeNull();
      expect(container.querySelector("embed")).toHaveAttribute(
        "type",
        "application/pdf"
      );
      expect(mockOnLoadError).not.toHaveBeenCalled();
    });

    it("does not start the iframe timeout for external non-pdf urls", () => {
      jest.useFakeTimers();

      render(
        <DocumentPreview
          type="url"
          renderMode="iframe"
          url="https://example.com/page"
        />
      );

      act(() => {
        jest.advanceTimersByTime(5000);
      });

      expect(screen.getByTitle("Document Preview").tagName).toBe("IFRAME");
    });

    it("moves from embed to object when a pdf embed fails", () => {
      const { container } = render(
        <DocumentPreview
          type="pdf"
          renderMode="embed"
          url={BLOB_PDF_URL}
          onLoadError={mockOnLoadError}
        />
      );

      fireEvent.error(container.querySelector("embed") as HTMLElement);

      expect(container.querySelector("embed")).toBeNull();
      expect(container.querySelector("object")).toHaveAttribute(
        "data",
        BLOB_PDF_URL
      );
      expect(mockOnLoadError).not.toHaveBeenCalled();
    });

    it("moves to the next pdf render mode when a pdf image render fails", () => {
      const { container } = render(
        <DocumentPreview
          type="pdf"
          renderMode="image"
          url={BLOB_PDF_URL}
          onLoadError={mockOnLoadError}
        />
      );

      fireEvent.error(screen.getByAltText("Preview"));

      expect(container.querySelector("iframe")).toHaveAttribute(
        "src",
        BLOB_PDF_URL
      );
      expect(mockOnLoadError).not.toHaveBeenCalled();
    });
  });

  describe("html rendering", () => {
    it("renders sanitized html in direct mode", () => {
      const { container } = render(
        <DocumentPreview
          type="html"
          renderMode="direct"
          content={'<p>Hello tenant</p><script>alert("x")</script>'}
        />
      );

      expect(screen.getByText("Hello tenant")).toBeInTheDocument();
      expect(container.querySelector("script")).toBeNull();
    });

    it("renders html content in iframe mode via a blob url and revokes it on unmount", () => {
      const { unmount } = render(
        <DocumentPreview
          type="html"
          renderMode="iframe"
          content="<p>Email body</p>"
          title="Email"
        />
      );

      const iframe = screen.getByTitle("Email");
      expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
      expect(iframe).toHaveAttribute("src", "blob:http://localhost/generated");
      expect(iframe).toHaveAttribute(
        "sandbox",
        "allow-scripts allow-same-origin"
      );

      unmount();

      expect(URL.revokeObjectURL).toHaveBeenCalledWith(
        "blob:http://localhost/generated"
      );
    });
  });

  describe("empty and error states", () => {
    it("shows the no content message when nothing is provided", () => {
      const { container } = render(
        <DocumentPreview type="pdf" renderMode="iframe" />
      );

      expect(screen.getByText("No content provided")).toBeInTheDocument();
      expect(container.querySelector(".document-preview")).toHaveClass("error");
    });

    it("renders sanitized fallback content when nothing is provided", () => {
      const { container } = render(
        <DocumentPreview
          type="html"
          renderMode="direct"
          fallbackContent={
            '<span>Template missing</span><img src="x" onerror="alert(1)" />'
          }
        />
      );

      expect(screen.getByText("Template missing")).toBeInTheDocument();
      expect(container.querySelector("img")).not.toHaveAttribute("onerror");
      expect(screen.queryByText("No content provided")).toBeNull();
    });

    it("refuses urls with dangerous protocols", () => {
      const { container } = render(
        <DocumentPreview
          type="url"
          renderMode="iframe"
          url="javascript:alert(1)"
        />
      );

      expect(screen.getByText("No content provided")).toBeInTheDocument();
      expect(container.querySelector("iframe")).toBeNull();
    });

    it("blocks external urls when external content is not allowed", () => {
      render(
        <DocumentPreview
          type="pdf"
          renderMode="iframe"
          url={EXTERNAL_PDF_URL}
          allowExternalContent={false}
        />
      );

      expect(
        screen.getByText("External content is not allowed")
      ).toBeInTheDocument();
    });

    it("respects an explicit isExternalUrl override", () => {
      render(
        <DocumentPreview
          type="pdf"
          renderMode="iframe"
          url={BLOB_PDF_URL}
          isExternalUrl
          allowExternalContent={false}
        />
      );

      expect(
        screen.getByText("External content is not allowed")
      ).toBeInTheDocument();
    });

    it("shows an unsupported message for unknown render modes", () => {
      render(
        <DocumentPreview
          type="url"
          renderMode={"canvas" as unknown as "iframe"}
          url="https://example.com/page"
        />
      );

      expect(
        screen.getByText("Unsupported render mode: canvas")
      ).toBeInTheDocument();
    });
  });
});

describe("PreviewModal", () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("calls onClose when the Close button is clicked", () => {
    render(
      <PreviewModal
        isOpen
        onClose={mockOnClose}
        previewProps={{
          type: "pdf",
          renderMode: "iframe",
          url: BLOB_PDF_URL,
        }}
      />
    );

    const [headerClose, footerClose] = screen.getAllByRole("button", {
      name: "Close",
    });
    expect(headerClose).toHaveClass("modal-close");

    fireEvent.click(footerClose);

    expect(mockOnClose).toHaveBeenCalled();
  });
});

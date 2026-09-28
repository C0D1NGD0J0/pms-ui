import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { FileInput } from "@components/FormElements/FileInput";

// Mock createPortal so MediaLightbox renders in test DOM
jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: any) => node,
}));

// Mock next/image used by MediaLightbox
jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { fill, priority, unoptimized, ...rest } = props;
    return <img {...rest} />;
  },
}));

// Stable blob URL for tests
const mockBlobUrl = "blob:http://localhost/test-image";
const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

beforeEach(() => {
  URL.createObjectURL = jest.fn(() => mockBlobUrl);
  URL.revokeObjectURL = jest.fn();
});

afterEach(() => {
  URL.createObjectURL = originalCreateObjectURL;
  URL.revokeObjectURL = originalRevokeObjectURL;
});

const createFile = (name: string, size: number, type = "image/png") =>
  new File(["x".repeat(size)], name, { type });

describe("FileInput", () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("empty state", () => {
    it("renders upload area with browse button", () => {
      render(<FileInput accept="image/*" onChange={mockOnChange} />);

      expect(screen.getByText(/select a file to upload/i)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /browse files/i })
      ).toBeInTheDocument();
    });

    it("shows image upload icon when fileType is image", () => {
      const { container } = render(
        <FileInput accept="image/*" onChange={mockOnChange} fileType="image" />
      );

      expect(container.querySelector(".bx-cloud-upload")).toBeInTheDocument();
    });

    it("shows file icon when fileType is document", () => {
      const { container } = render(
        <FileInput accept=".pdf" onChange={mockOnChange} fileType="document" />
      );

      expect(container.querySelector(".bx-file")).toBeInTheDocument();
    });

    it("shows instruction text when provided", () => {
      render(
        <FileInput
          accept="image/*"
          onChange={mockOnChange}
          instructionText="JPG or PNG (max 5MB)"
        />
      );

      expect(screen.getByText("JPG or PNG (max 5MB)")).toBeInTheDocument();
    });

    it("shows plural text for multi-file mode", () => {
      render(<FileInput accept="image/*" onChange={mockOnChange} multiImage />);

      expect(screen.getByText(/select files to upload/i)).toBeInTheDocument();
    });
  });

  describe("single file selection", () => {
    it("calls onChange with the selected file", () => {
      render(<FileInput accept="image/*" onChange={mockOnChange} />);

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      const file = createFile("photo.png", 1024);
      fireEvent.change(input, { target: { files: [file] } });

      expect(mockOnChange).toHaveBeenCalledWith(file);
    });

    it("displays the selected file name and size", () => {
      render(<FileInput accept="image/*" onChange={mockOnChange} />);

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      fireEvent.change(input, {
        target: { files: [createFile("photo.png", 2048)] },
      });

      expect(screen.getByText("photo.png")).toBeInTheDocument();
    });

    it("shows image thumbnail for image files", () => {
      render(
        <FileInput accept="image/*" onChange={mockOnChange} fileType="image" />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      fireEvent.change(input, {
        target: { files: [createFile("photo.png", 1024)] },
      });

      const thumbnail = screen.getByAltText("photo.png");
      expect(thumbnail).toBeInTheDocument();
      expect(thumbnail).toHaveAttribute("src", mockBlobUrl);
    });

    it("shows file icon for non-image files", () => {
      const { container } = render(
        <FileInput accept=".pdf" onChange={mockOnChange} fileType="document" />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      const file = new File(["content"], "doc.pdf", {
        type: "application/pdf",
      });
      fireEvent.change(input, { target: { files: [file] } });

      expect(container.querySelector(".file-icon")).toBeInTheDocument();
    });

    it("removes the file when remove button is clicked", () => {
      const { container } = render(
        <FileInput accept="image/*" onChange={mockOnChange} />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      fireEvent.change(input, {
        target: { files: [createFile("photo.png", 1024)] },
      });

      mockOnChange.mockClear();
      // The remove button is inside .selected-file, has btn-rounded class
      const removeBtn = container.querySelector(
        ".selected-file .btn-rounded"
      ) as HTMLElement;
      fireEvent.click(removeBtn);

      expect(mockOnChange).toHaveBeenCalledWith(null);
    });
  });

  describe("multi-file selection", () => {
    it("calls onChange with array of files", () => {
      render(<FileInput accept="image/*" onChange={mockOnChange} multiImage />);

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      const files = [createFile("a.png", 1024), createFile("b.png", 2048)];
      fireEvent.change(input, { target: { files } });

      expect(mockOnChange).toHaveBeenCalledWith(files);
    });

    it("limits files to maxFiles", () => {
      render(
        <FileInput
          accept="image/*"
          onChange={mockOnChange}
          multiImage
          maxFiles={2}
        />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      const files = [
        createFile("a.png", 100),
        createFile("b.png", 100),
        createFile("c.png", 100),
      ];
      fireEvent.change(input, { target: { files } });

      // Should only pass first 2 files
      expect(mockOnChange).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ name: "a.png" }),
          expect.objectContaining({ name: "b.png" }),
        ])
      );
      const calledWith = mockOnChange.mock.calls[0][0];
      expect(calledWith).toHaveLength(2);
    });

    it("shows file count and total size info", () => {
      render(
        <FileInput
          accept="image/*"
          onChange={mockOnChange}
          multiImage
          maxFiles={10}
          totalSizeAllowed={50}
        />
      );

      expect(screen.getByText(/files:/i)).toBeInTheDocument();
      expect(screen.getByText(/total size:/i)).toBeInTheDocument();
    });

    it("shows Add More button after file selection", () => {
      render(
        <FileInput
          accept="image/*"
          onChange={mockOnChange}
          multiImage
          maxFiles={5}
        />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      fireEvent.change(input, {
        target: { files: [createFile("a.png", 1024)] },
      });

      expect(
        screen.getByRole("button", { name: /add more/i })
      ).toBeInTheDocument();
    });

    it("removes individual file from multi-selection", () => {
      const { container } = render(
        <FileInput
          accept="image/*"
          onChange={mockOnChange}
          multiImage
          maxFiles={5}
        />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      fireEvent.change(input, {
        target: {
          files: [createFile("a.png", 1024), createFile("b.png", 2048)],
        },
      });

      mockOnChange.mockClear();
      // Each .file-item has a .btn-rounded remove button
      const removeButtons = container.querySelectorAll(
        ".file-item .btn-rounded"
      );
      fireEvent.click(removeButtons[0]);

      expect(mockOnChange).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({ name: "b.png" })])
      );
    });
  });

  describe("size validation", () => {
    it("calls onError when total size exceeds limit", () => {
      const mockOnError = jest.fn();
      render(
        <FileInput
          accept="image/*"
          onChange={mockOnChange}
          multiImage
          totalSizeAllowed={1}
          onError={mockOnError}
        />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      // 2MB file exceeds 1MB limit
      const bigFile = createFile("huge.png", 2 * 1024 * 1024);
      fireEvent.change(input, { target: { files: [bigFile] } });

      expect(mockOnError).toHaveBeenCalledWith(
        "Total file size cannot exceed 1MB"
      );
      expect(mockOnChange).not.toHaveBeenCalled();
    });
  });

  describe("disabled state", () => {
    it("adds disabled class to container", () => {
      const { container } = render(
        <FileInput accept="image/*" onChange={mockOnChange} disabled />
      );

      expect(
        container.querySelector(".file-input-disabled")
      ).toBeInTheDocument();
    });

    it("disables the file input element", () => {
      render(<FileInput accept="image/*" onChange={mockOnChange} disabled />);

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      expect(input).toBeDisabled();
    });
  });

  describe("image preview lightbox", () => {
    it("opens lightbox when thumbnail is clicked", () => {
      render(
        <FileInput
          accept="image/*"
          onChange={mockOnChange}
          multiImage
          fileType="image"
        />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      fireEvent.change(input, {
        target: { files: [createFile("photo.png", 1024)] },
      });

      const thumbnail = screen.getByAltText("photo.png");
      fireEvent.click(thumbnail.closest(".file-thumbnail")!);

      // MediaLightbox should render
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("closes lightbox when close button is clicked", () => {
      render(
        <FileInput
          accept="image/*"
          onChange={mockOnChange}
          multiImage
          fileType="image"
        />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      fireEvent.change(input, {
        target: { files: [createFile("photo.png", 1024)] },
      });

      fireEvent.click(
        screen.getByAltText("photo.png").closest(".file-thumbnail")!
      );
      expect(screen.getByRole("dialog")).toBeInTheDocument();

      fireEvent.click(screen.getByLabelText("Close"));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("revokes object URLs on unmount", () => {
      const { unmount } = render(
        <FileInput accept="image/*" onChange={mockOnChange} fileType="image" />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      fireEvent.change(input, {
        target: { files: [createFile("photo.png", 1024)] },
      });

      expect(URL.createObjectURL).toHaveBeenCalled();

      unmount();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith(mockBlobUrl);
    });
  });

  describe("resetAfterChange", () => {
    it("clears selected files after onChange is called", () => {
      render(
        <FileInput accept="image/*" onChange={mockOnChange} resetAfterChange />
      );

      const input = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      fireEvent.change(input, {
        target: { files: [createFile("photo.png", 1024)] },
      });

      // Should have called onChange but show empty upload area
      expect(mockOnChange).toHaveBeenCalled();
      expect(screen.getByText(/select a file to upload/i)).toBeInTheDocument();
    });
  });
});

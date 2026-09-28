import { render } from "@tests/utils/test-utils";
import { MediaItem } from "@components/ImageGallery";
import { MediaLightbox } from "@components/MediaLightbox";
import { fireEvent, screen } from "@testing-library/react";

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { fill, priority, unoptimized, ...rest } = props;
    return <img data-unoptimized={String(!!unoptimized)} {...rest} />;
  },
}));

const items: MediaItem[] = [
  { url: "/img/one.jpg", type: "image", filename: "one.jpg" },
  { url: "/img/two.jpg", type: "image", filename: "two.jpg" },
  { url: "/img/three.jpg", type: "image", filename: "three.jpg" },
];

describe("MediaLightbox", () => {
  const mockOnClose = jest.fn();
  const mockOnChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders nothing when activeIndex is null", () => {
    const { container } = render(
      <MediaLightbox
        items={items}
        activeIndex={null}
        onClose={mockOnClose}
        onChange={mockOnChange}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders the active image", () => {
    render(
      <MediaLightbox
        items={items}
        activeIndex={0}
        onClose={mockOnClose}
        onChange={mockOnChange}
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByAltText("one.jpg")).toBeInTheDocument();
  });

  it("shows counter with current position", () => {
    render(
      <MediaLightbox
        items={items}
        activeIndex={1}
        onClose={mockOnClose}
        onChange={mockOnChange}
      />
    );

    expect(screen.getByText("2 / 3")).toBeInTheDocument();
  });

  it("shows filename in caption", () => {
    render(
      <MediaLightbox
        items={items}
        activeIndex={0}
        onClose={mockOnClose}
        onChange={mockOnChange}
      />
    );

    expect(screen.getByText("one.jpg")).toBeInTheDocument();
  });

  describe("navigation", () => {
    it("navigates to next image on Next button click", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      fireEvent.click(screen.getByLabelText("Next"));
      expect(mockOnChange).toHaveBeenCalledWith(1);
    });

    it("navigates to previous image on Previous button click", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={1}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      fireEvent.click(screen.getByLabelText("Previous"));
      expect(mockOnChange).toHaveBeenCalledWith(0);
    });

    it("wraps to last image when pressing Previous on first", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      fireEvent.click(screen.getByLabelText("Previous"));
      expect(mockOnChange).toHaveBeenCalledWith(2);
    });

    it("wraps to first image when pressing Next on last", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={2}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      fireEvent.click(screen.getByLabelText("Next"));
      expect(mockOnChange).toHaveBeenCalledWith(0);
    });

    it("hides nav buttons for single-item gallery", () => {
      render(
        <MediaLightbox
          items={[items[0]]}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      expect(screen.queryByLabelText("Previous")).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Next")).not.toBeInTheDocument();
    });
  });

  describe("keyboard navigation", () => {
    it("closes on Escape key", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      fireEvent.keyDown(window, { key: "Escape" });
      expect(mockOnClose).toHaveBeenCalled();
    });

    it("navigates forward on ArrowRight", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      fireEvent.keyDown(window, { key: "ArrowRight" });
      expect(mockOnChange).toHaveBeenCalledWith(1);
    });

    it("navigates backward on ArrowLeft", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={1}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      fireEvent.keyDown(window, { key: "ArrowLeft" });
      expect(mockOnChange).toHaveBeenCalledWith(0);
    });
  });

  describe("close behavior", () => {
    it("calls onClose when close button is clicked", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      fireEvent.click(screen.getByLabelText("Close"));
      expect(mockOnClose).toHaveBeenCalled();
    });

    it("calls onClose when backdrop is clicked", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      fireEvent.click(screen.getByRole("dialog"));
      expect(mockOnClose).toHaveBeenCalled();
    });

    it("does not close when image content is clicked", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      const content = screen
        .getByRole("dialog")
        .querySelector(".media-lightbox__content")!;
      fireEvent.click(content);
      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  describe("button types", () => {
    it("all buttons have type=button to prevent form submission", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      const buttons = screen.getAllByRole("button");
      buttons.forEach((button) => {
        expect(button).toHaveAttribute("type", "button");
      });
    });
  });

  describe("blob URL support", () => {
    it("renders with unoptimized when src is a blob URL", () => {
      const blobItems: MediaItem[] = [
        {
          url: "blob:http://localhost/abc123",
          type: "image",
          filename: "upload.png",
        },
      ];

      render(
        <MediaLightbox
          items={blobItems}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      const img = screen.getByAltText("upload.png");
      expect(img).toHaveAttribute("data-unoptimized", "true");
    });

    it("renders with unoptimized when src is a presigned S3 URL", () => {
      const presignedItems: MediaItem[] = [
        {
          url: "https://bucket.s3.ca-central-1.amazonaws.com/property/a.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=abc",
          type: "image",
          filename: "a.png",
        },
      ];

      render(
        <MediaLightbox
          items={presignedItems}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      expect(screen.getByAltText("a.png")).toHaveAttribute(
        "data-unoptimized",
        "true"
      );
    });

    it("keeps Next.js optimization for regular URLs", () => {
      render(
        <MediaLightbox
          items={items}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      expect(screen.getByAltText("one.jpg")).toHaveAttribute(
        "data-unoptimized",
        "false"
      );
    });
  });

  describe("video support", () => {
    it("renders video element for video items", () => {
      const videoItems: MediaItem[] = [
        { url: "/vid/clip.mp4", type: "video", filename: "clip.mp4" },
      ];

      render(
        <MediaLightbox
          items={videoItems}
          activeIndex={0}
          onClose={mockOnClose}
          onChange={mockOnChange}
        />
      );

      const video = screen.getByRole("dialog").querySelector("video");
      expect(video).toBeInTheDocument();
    });
  });
});

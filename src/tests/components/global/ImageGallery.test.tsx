import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { ImageGallery, MediaItem } from "@components/ImageGallery";

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { fill, priority, unoptimized, ...rest } = props;
    return <img data-unoptimized={String(!!unoptimized)} {...rest} />;
  },
}));

const presignedUrl = (name: string) =>
  `https://property-management-sys.s3.ca-central-1.amazonaws.com/property/${name}?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=3600&X-Amz-Signature=abc123`;

const presignedItems: MediaItem[] = [
  { url: presignedUrl("front.png"), type: "image", filename: "front.png" },
  { url: presignedUrl("back.png"), type: "image", filename: "back.png" },
];

const plainItems: MediaItem[] = [
  { url: "/img/one.jpg", type: "image", filename: "one.jpg" },
  { url: "/img/two.jpg", type: "image", filename: "two.jpg" },
];

describe("ImageGallery", () => {
  it("renders nothing without items", () => {
    const { container } = render(<ImageGallery mediaItems={[]} />);
    expect(container.firstChild).toBeNull();
  });

  describe("sidebar layout", () => {
    it("skips the Next.js optimizer for presigned S3 URLs (main + thumbnails)", () => {
      render(<ImageGallery mediaItems={presignedItems} title="Gallery" />);

      const images = screen
        .getAllByRole("img")
        .filter((el) => el.tagName === "IMG");
      expect(images.length).toBeGreaterThanOrEqual(3);
      images.forEach((img) =>
        expect(img).toHaveAttribute("data-unoptimized", "true")
      );
    });

    it("keeps optimization for regular URLs", () => {
      render(<ImageGallery mediaItems={plainItems} />);
      screen
        .getAllByRole("img")
        .filter((el) => el.tagName === "IMG")
        .forEach((img) =>
          expect(img).toHaveAttribute("data-unoptimized", "false")
        );
    });

    it("switches the main image when a thumbnail is clicked", () => {
      const { container } = render(<ImageGallery mediaItems={plainItems} />);
      const thumbnails = container.querySelectorAll(".sidebar-thumbnail");
      fireEvent.click(thumbnails[1]);

      const main = container.querySelector(".sidebar-gallery-main img");
      expect(main).toHaveAttribute("src", "/img/two.jpg");
      expect(thumbnails[1]).toHaveClass("active");
    });

    it("maps property images into gallery items", () => {
      render(
        <ImageGallery
          images={[{ url: presignedUrl("x.png"), filename: "x.png" }] as any}
        />
      );
      expect(screen.getByAltText("x.png")).toHaveAttribute(
        "data-unoptimized",
        "true"
      );
    });
  });

  describe("grid layout", () => {
    it("skips the Next.js optimizer for presigned S3 URLs", () => {
      render(<ImageGallery mediaItems={presignedItems} layout="grid" />);
      expect(screen.getByAltText("front.png")).toHaveAttribute(
        "data-unoptimized",
        "true"
      );
      expect(screen.getByAltText("back.png")).toHaveAttribute(
        "data-unoptimized",
        "true"
      );
    });
  });

  describe("files still being saved", () => {
    const pending = (status: "uploading" | "failed") => ({
      id: "p1",
      file: new File(["x"], "new.png", { type: "image/png" }),
      url: "blob:new-preview",
      ownsUrl: true,
      filename: "new.png",
      type: "image" as const,
      status,
      group: "images",
    });

    it("shows a picked photo with an uploading badge after the saved images", () => {
      const { container } = render(
        <ImageGallery
          layout="grid"
          mediaItems={plainItems}
          pendingMedia={[pending("uploading")]}
        />
      );

      expect(screen.getByAltText("new.png")).toHaveAttribute(
        "src",
        "blob:new-preview"
      );
      expect(screen.getByText("Uploading…")).toBeInTheDocument();
      expect(container.querySelectorAll(".media-gallery__thumb")).toHaveLength(
        3
      );
    });

    it("renders a gallery for a failed upload even without saved images", () => {
      const { container } = render(
        <ImageGallery images={[]} pendingMedia={[pending("failed")]} />
      );

      expect(screen.getByText("Upload failed")).toBeInTheDocument();
      expect(container.querySelector(".sidebar-gallery-main")).toHaveClass(
        "is-failed"
      );
    });
  });
});

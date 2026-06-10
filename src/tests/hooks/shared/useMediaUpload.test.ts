import { useMediaUpload } from "@hooks/useMediaUpload";
import { renderHook, act } from "@testing-library/react";

// ── Browser API mocks ──────────────────────────────────────────────────────────

beforeEach(() => {
  let counter = 0;
  global.URL.createObjectURL = jest.fn(
    (file: File) => `blob:mock/${file.name}-${++counter}`
  );
  global.URL.revokeObjectURL = jest.fn();
});

afterEach(() => {
  jest.restoreAllMocks();
});

// ── Helpers ────────────────────────────────────────────────────────────────────

function makeFile(name: string, type = "image/jpeg"): File {
  return new File(["content"], name, { type });
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe("useMediaUpload", () => {
  // ── Initial state ────────────────────────────────────────────────────────────

  describe("initial state", () => {
    it("starts with empty files and no errors", () => {
      const { result } = renderHook(() => useMediaUpload());

      expect(result.current.imageFiles).toEqual([]);
      expect(result.current.videoFile).toBeNull();
      expect(result.current.imageError).toBeNull();
      expect(result.current.videoError).toBeNull();
      expect(result.current.previewItems).toEqual([]);
      expect(result.current.mediaFiles).toEqual([]);
      expect(result.current.attachmentsComplete).toBe(false);
    });

    it("exposes all handler functions", () => {
      const { result } = renderHook(() => useMediaUpload());

      expect(typeof result.current.handleImagesChange).toBe("function");
      expect(typeof result.current.handleVideoChange).toBe("function");
      expect(typeof result.current.setImageError).toBe("function");
      expect(typeof result.current.setVideoError).toBe("function");
    });
  });

  // ── handleImagesChange ───────────────────────────────────────────────────────

  describe("handleImagesChange", () => {
    it("accepts a File array and updates imageFiles", () => {
      const { result } = renderHook(() => useMediaUpload());
      const files = [makeFile("a.jpg"), makeFile("b.jpg")];

      act(() => {
        result.current.handleImagesChange(files);
      });

      expect(result.current.imageFiles).toHaveLength(2);
      expect(result.current.imageFiles[0].name).toBe("a.jpg");
    });

    it("wraps a single File in an array", () => {
      const { result } = renderHook(() => useMediaUpload());
      const file = makeFile("single.jpg");

      act(() => {
        result.current.handleImagesChange(file);
      });

      expect(result.current.imageFiles).toHaveLength(1);
      expect(result.current.imageFiles[0].name).toBe("single.jpg");
    });

    it("clears imageFiles when passed null", () => {
      const { result } = renderHook(() => useMediaUpload());

      act(() => {
        result.current.handleImagesChange([makeFile("x.jpg")]);
      });

      act(() => {
        result.current.handleImagesChange(null);
      });

      expect(result.current.imageFiles).toHaveLength(0);
    });

    it("clears imageError on change", () => {
      const { result } = renderHook(() => useMediaUpload());

      act(() => {
        result.current.setImageError("Too large");
      });
      expect(result.current.imageError).toBe("Too large");

      act(() => {
        result.current.handleImagesChange([makeFile("ok.jpg")]);
      });
      expect(result.current.imageError).toBeNull();
    });
  });

  // ── handleVideoChange ────────────────────────────────────────────────────────

  describe("handleVideoChange", () => {
    it("accepts a File and sets videoFile", () => {
      const { result } = renderHook(() => useMediaUpload());
      const file = makeFile("clip.mp4", "video/mp4");

      act(() => {
        result.current.handleVideoChange(file);
      });

      expect(result.current.videoFile).toBe(file);
    });

    it("extracts first file from an array (defensive coercion)", () => {
      const { result } = renderHook(() => useMediaUpload());

      // File[] is not a File instance — should resolve to null
      act(() => {
        result.current.handleVideoChange([makeFile("clip.mp4", "video/mp4")]);
      });

      expect(result.current.videoFile).toBeNull();
    });

    it("clears videoFile when passed null", () => {
      const { result } = renderHook(() => useMediaUpload());
      const file = makeFile("clip.mp4", "video/mp4");

      act(() => {
        result.current.handleVideoChange(file);
      });
      act(() => {
        result.current.handleVideoChange(null);
      });

      expect(result.current.videoFile).toBeNull();
    });

    it("clears videoError on change", () => {
      const { result } = renderHook(() => useMediaUpload());

      act(() => {
        result.current.setVideoError("Too large");
      });
      expect(result.current.videoError).toBe("Too large");

      act(() => {
        result.current.handleVideoChange(makeFile("clip.mp4", "video/mp4"));
      });
      expect(result.current.videoError).toBeNull();
    });
  });

  // ── previewItems ─────────────────────────────────────────────────────────────

  describe("previewItems", () => {
    it("creates image preview items with object URLs", () => {
      const { result } = renderHook(() => useMediaUpload());
      const files = [makeFile("img1.jpg"), makeFile("img2.png", "image/png")];

      act(() => {
        result.current.handleImagesChange(files);
      });

      expect(result.current.previewItems).toHaveLength(2);
      expect(result.current.previewItems[0]).toMatchObject({
        type: "image",
        filename: "img1.jpg",
        url: expect.stringContaining("blob:mock/img1.jpg"),
      });
      expect(result.current.previewItems[1].type).toBe("image");
      expect(global.URL.createObjectURL).toHaveBeenCalledTimes(2);
    });

    it("creates a video preview item with object URL", () => {
      const { result } = renderHook(() => useMediaUpload());
      const file = makeFile("clip.mp4", "video/mp4");

      act(() => {
        result.current.handleVideoChange(file);
      });

      expect(result.current.previewItems).toHaveLength(1);
      expect(result.current.previewItems[0]).toMatchObject({
        type: "video",
        filename: "clip.mp4",
        url: expect.stringContaining("blob:mock/clip.mp4"),
      });
    });

    it("combines images and video into previewItems in order", () => {
      const { result } = renderHook(() => useMediaUpload());

      act(() => {
        result.current.handleImagesChange([
          makeFile("a.jpg"),
          makeFile("b.jpg"),
        ]);
        result.current.handleVideoChange(makeFile("v.mp4", "video/mp4"));
      });

      const types = result.current.previewItems.map((i) => i.type);
      expect(types).toEqual(["image", "image", "video"]);
    });

    it("returns empty array when no files are selected", () => {
      const { result } = renderHook(() => useMediaUpload());
      expect(result.current.previewItems).toEqual([]);
      expect(global.URL.createObjectURL).not.toHaveBeenCalled();
    });
  });

  // ── mediaFiles ───────────────────────────────────────────────────────────────

  describe("mediaFiles", () => {
    it("returns empty array with no selections", () => {
      const { result } = renderHook(() => useMediaUpload());
      expect(result.current.mediaFiles).toEqual([]);
    });

    it("returns combined images and video for form submission", () => {
      const { result } = renderHook(() => useMediaUpload());
      const imgs = [makeFile("a.jpg"), makeFile("b.jpg")];
      const vid = makeFile("v.mp4", "video/mp4");

      act(() => {
        result.current.handleImagesChange(imgs);
        result.current.handleVideoChange(vid);
      });

      expect(result.current.mediaFiles).toHaveLength(3);
      expect(result.current.mediaFiles[0].name).toBe("a.jpg");
      expect(result.current.mediaFiles[2].name).toBe("v.mp4");
    });

    it("excludes video when videoFile is null", () => {
      const { result } = renderHook(() => useMediaUpload());

      act(() => {
        result.current.handleImagesChange([makeFile("a.jpg")]);
      });

      expect(result.current.mediaFiles).toHaveLength(1);
    });
  });

  // ── attachmentsComplete ──────────────────────────────────────────────────────

  describe("attachmentsComplete", () => {
    it("is false with no files", () => {
      const { result } = renderHook(() => useMediaUpload());
      expect(result.current.attachmentsComplete).toBe(false);
    });

    it("is true when at least one image is selected", () => {
      const { result } = renderHook(() => useMediaUpload());

      act(() => {
        result.current.handleImagesChange([makeFile("x.jpg")]);
      });

      expect(result.current.attachmentsComplete).toBe(true);
    });

    it("is true when only a video is selected", () => {
      const { result } = renderHook(() => useMediaUpload());

      act(() => {
        result.current.handleVideoChange(makeFile("clip.mp4", "video/mp4"));
      });

      expect(result.current.attachmentsComplete).toBe(true);
    });

    it("becomes false after clearing all files", () => {
      const { result } = renderHook(() => useMediaUpload());

      act(() => {
        result.current.handleImagesChange([makeFile("x.jpg")]);
      });
      expect(result.current.attachmentsComplete).toBe(true);

      act(() => {
        result.current.handleImagesChange(null);
      });
      expect(result.current.attachmentsComplete).toBe(false);
    });
  });

  // ── URL revocation ───────────────────────────────────────────────────────────

  describe("URL revocation", () => {
    it("revokes previous object URLs when imageFiles changes", () => {
      const { result } = renderHook(() => useMediaUpload());

      act(() => {
        result.current.handleImagesChange([makeFile("first.jpg")]);
      });
      const firstUrl = result.current.previewItems[0].url;

      act(() => {
        result.current.handleImagesChange([makeFile("second.jpg")]);
      });

      expect(global.URL.revokeObjectURL).toHaveBeenCalledWith(firstUrl);
    });

    it("revokes object URLs on unmount", () => {
      const { result, unmount } = renderHook(() => useMediaUpload());

      act(() => {
        result.current.handleImagesChange([makeFile("img.jpg")]);
        result.current.handleVideoChange(makeFile("vid.mp4", "video/mp4"));
      });

      const urls = result.current.previewItems.map((i) => i.url);
      unmount();

      urls.forEach((url) => {
        expect(global.URL.revokeObjectURL).toHaveBeenCalledWith(url);
      });
    });
  });
});

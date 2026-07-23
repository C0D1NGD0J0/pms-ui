import { renderHook, act } from "@testing-library/react";
import { useMediaCapture } from "@hooks/useMediaCapture";

function createMockFile(
  name: string,
  sizeInBytes: number,
  type = "image/jpeg"
): File {
  const buffer = new ArrayBuffer(sizeInBytes);
  return new File([buffer], name, { type });
}

function createChangeEvent(files: File[]) {
  const fileList = {
    length: files.length,
    item: (i: number) => files[i] ?? null,
    [Symbol.iterator]: function* () {
      for (let i = 0; i < files.length; i++) yield files[i];
    },
  } as unknown as FileList;

  // Use a plain object — jsdom doesn't support DataTransfer
  const target = { files: fileList, value: "C:\\fakepath\\file" };
  return { target } as unknown as React.ChangeEvent<HTMLInputElement>;
}

describe("useMediaCapture", () => {
  it("starts with an empty file list", () => {
    const { result } = renderHook(() => useMediaCapture());
    expect(result.current.files).toEqual([]);
  });

  it("accepts image files via handleFileChange", () => {
    const { result } = renderHook(() => useMediaCapture());
    const file = createMockFile("photo.jpg", 1024);

    act(() => {
      result.current.handleFileChange(createChangeEvent([file]));
    });

    expect(result.current.files).toHaveLength(1);
    expect(result.current.files[0].name).toBe("photo.jpg");
  });

  it("accepts multiple files at once", () => {
    const { result } = renderHook(() => useMediaCapture());

    act(() => {
      result.current.handleFileChange(
        createChangeEvent([
          createMockFile("a.jpg", 1024),
          createMockFile("b.png", 2048),
        ])
      );
    });

    expect(result.current.files).toHaveLength(2);
  });

  it("accumulates files across multiple changes", () => {
    const { result } = renderHook(() => useMediaCapture());

    act(() => {
      result.current.handleFileChange(
        createChangeEvent([createMockFile("a.jpg", 1024)])
      );
    });
    act(() => {
      result.current.handleFileChange(
        createChangeEvent([createMockFile("b.jpg", 1024)])
      );
    });

    expect(result.current.files).toHaveLength(2);
  });

  it("removes a file by index", () => {
    const { result } = renderHook(() => useMediaCapture());

    act(() => {
      result.current.handleFileChange(
        createChangeEvent([
          createMockFile("a.jpg", 1024),
          createMockFile("b.jpg", 1024),
          createMockFile("c.jpg", 1024),
        ])
      );
    });

    act(() => {
      result.current.removeFile(1);
    });

    expect(result.current.files).toHaveLength(2);
    expect(result.current.files[0].name).toBe("a.jpg");
    expect(result.current.files[1].name).toBe("c.jpg");
  });

  it("clears all files", () => {
    const { result } = renderHook(() => useMediaCapture());

    act(() => {
      result.current.handleFileChange(
        createChangeEvent([
          createMockFile("a.jpg", 1024),
          createMockFile("b.jpg", 1024),
        ])
      );
    });

    act(() => {
      result.current.clearFiles();
    });

    expect(result.current.files).toEqual([]);
  });

  it("rejects images exceeding maxImageSize", () => {
    const onReject = jest.fn();
    const maxImageSize = 5 * 1024 * 1024; // 5MB

    const { result } = renderHook(() =>
      useMediaCapture({ maxImageSize, onReject })
    );

    const bigFile = createMockFile("huge.jpg", 6 * 1024 * 1024);

    act(() => {
      result.current.handleFileChange(createChangeEvent([bigFile]));
    });

    expect(result.current.files).toHaveLength(0);
    expect(onReject).toHaveBeenCalledWith("File exceeds 5MB limit", bigFile);
  });

  it("enforces maxImages limit", () => {
    const onReject = jest.fn();

    const { result } = renderHook(() =>
      useMediaCapture({ maxImages: 2, onReject })
    );

    act(() => {
      result.current.handleFileChange(
        createChangeEvent([
          createMockFile("a.jpg", 1024),
          createMockFile("b.jpg", 1024),
        ])
      );
    });

    act(() => {
      result.current.handleFileChange(
        createChangeEvent([createMockFile("c.jpg", 1024)])
      );
    });

    expect(result.current.files).toHaveLength(2);
    expect(onReject).toHaveBeenCalledWith(
      "Maximum of 2 image files reached",
      expect.any(File)
    );
  });

  it("blocks video files when video is in BLOCKED_TYPES", () => {
    const onReject = jest.fn();

    const { result } = renderHook(() => useMediaCapture({ onReject }));

    const video = createMockFile("clip.mp4", 1024, "video/mp4");

    act(() => {
      result.current.handleFileChange(createChangeEvent([video]));
    });

    expect(result.current.files).toHaveLength(0);
    expect(onReject).toHaveBeenCalledWith(
      "Video uploads are not supported yet",
      video
    );
  });

  it("returns correct acceptAttr for image mediaType", () => {
    const { result } = renderHook(() =>
      useMediaCapture({ mediaType: "image" })
    );
    expect(result.current.acceptAttr).toBe("image/*");
  });

  it("returns image-only acceptAttr when video is blocked", () => {
    const { result } = renderHook(() => useMediaCapture({ mediaType: "all" }));
    // "all" falls back to "image/*" because video is in BLOCKED_TYPES
    expect(result.current.acceptAttr).toBe("image/*");
  });

  it("resets input value after file change for re-selection", () => {
    const { result } = renderHook(() => useMediaCapture());
    const event = createChangeEvent([createMockFile("a.jpg", 1024)]);

    act(() => {
      result.current.handleFileChange(event);
    });

    expect(event.target.value).toBe("");
  });
});

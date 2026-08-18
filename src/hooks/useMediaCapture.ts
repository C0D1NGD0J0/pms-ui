"use client";

import { ChangeEvent, useCallback, useState } from "react";

type MediaType = "image" | "video" | "all";

interface MediaCaptureOptions {
  /** Which media types to accept. Defaults to "image". */
  mediaType?: MediaType;
  /** Max image file size in bytes. Defaults to 10MB. */
  maxImageSize?: number;
  /** Max video file size in bytes. Defaults to 600MB. */
  maxVideoSize?: number;
  /** Max number of image files allowed. Defaults to 10. */
  maxImages?: number;
  /** Max number of video files allowed. Defaults to 2. */
  maxVideos?: number;
  /** Callback when a file is rejected (too large, wrong type, limit reached). */
  onReject?: (reason: string, file: File) => void;
}

interface UseMediaCaptureReturn {
  files: File[];
  /** Pass as onChange to `<input type="file">` elements. */
  handleFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  removeFile: (index: number) => void;
  clearFiles: () => void;
  /** The `accept` attribute value to put on the `<input>`. */
  acceptAttr: string;
}

const ACCEPT_MAP: Record<MediaType, string> = {
  image: "image/*",
  video: "video/*",
  all: "image/*,video/*",
};

const BLOCKED_TYPES: MediaType[] = ["video", "all"];

const DEFAULT_MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const DEFAULT_MAX_VIDEO_SIZE = 600 * 1024 * 1024; // 600MB
const DEFAULT_MAX_IMAGES = 10;
const DEFAULT_MAX_VIDEOS = 2;

/**
 * Manages media files captured via `<input type="file">`.
 *
 * Usage: render hidden inputs in your component —
 *   <input type="file" accept={acceptAttr} capture="environment" onChange={handleFileChange} />  ← camera
 *   <input type="file" accept={acceptAttr} multiple onChange={handleFileChange} />               ← gallery/picker
 *
 * `capture="environment"` opens the native camera on PWA/mobile.
 * On desktop it falls back to the standard file picker.
 *
 * Video support is defined but currently blocked — enable by removing
 * the type from BLOCKED_TYPES when the backend supports video uploads.
 */
export function useMediaCapture(
  options: MediaCaptureOptions = {}
): UseMediaCaptureReturn {
  const {
    mediaType = "image",
    maxImageSize = DEFAULT_MAX_IMAGE_SIZE,
    maxVideoSize = DEFAULT_MAX_VIDEO_SIZE,
    maxImages = DEFAULT_MAX_IMAGES,
    maxVideos = DEFAULT_MAX_VIDEOS,
    onReject,
  } = options;

  const [files, setFiles] = useState<File[]>([]);

  // Filter out blocked types from the accept attribute so the file picker
  // doesn't show options the hook will reject anyway
  const effectiveAccept =
    BLOCKED_TYPES.includes(mediaType) && mediaType !== "image"
      ? ACCEPT_MAP["image"]
      : ACCEPT_MAP[mediaType];
  const acceptAttr = effectiveAccept;

  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const incoming = e.target.files;
      if (!incoming?.length) return;

      const accepted: File[] = [];

      for (const file of Array.from(incoming)) {
        const isVideo = file.type.startsWith("video/");

        // Block video types until backend supports them
        if (isVideo && BLOCKED_TYPES.includes("video")) {
          onReject?.("Video uploads are not supported yet", file);
          continue;
        }

        // Size validation — different limits for images vs videos
        const sizeLimit = isVideo ? maxVideoSize : maxImageSize;
        if (file.size > sizeLimit) {
          const sizeMB = Math.round(sizeLimit / 1024 / 1024);
          onReject?.(`File exceeds ${sizeMB}MB limit`, file);
          continue;
        }

        accepted.push(file);
      }

      setFiles((prev) => {
        const result = [...prev];

        for (const file of accepted) {
          const isVideo = file.type.startsWith("video/");
          const currentCount = result.filter((f) =>
            isVideo ? f.type.startsWith("video/") : !f.type.startsWith("video/")
          ).length;
          const limit = isVideo ? maxVideos : maxImages;

          if (currentCount >= limit) {
            const label = isVideo ? "video" : "image";
            onReject?.(`Maximum of ${limit} ${label} files reached`, file);
            continue;
          }

          result.push(file);
        }

        return result;
      });

      // Reset so the same file can be re-selected
      e.target.value = "";
    },
    [maxImageSize, maxVideoSize, maxImages, maxVideos, onReject]
  );

  const removeFile = useCallback((index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearFiles = useCallback(() => {
    setFiles([]);
  }, []);

  return { files, handleFileChange, removeFile, clearFiles, acceptAttr };
}

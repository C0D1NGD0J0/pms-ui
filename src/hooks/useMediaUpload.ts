"use client";

import { useEffect, useState, useMemo } from "react";
import type { MediaItem } from "@components/ImageGallery";

export interface UseMediaUploadReturn {
  imageFiles: File[];
  videoFile: File | null;
  imageError: string | null;
  videoError: string | null;
  previewItems: MediaItem[];
  mediaFiles: File[];
  attachmentsComplete: boolean;
  handleImagesChange: (files: File | File[] | null) => void;
  handleVideoChange: (file: File | File[] | null) => void;
  handleMediaChange: (files: File | File[] | null) => void;
  setImageError: React.Dispatch<React.SetStateAction<string | null>>;
  setVideoError: React.Dispatch<React.SetStateAction<string | null>>;
}

export function useMediaUpload(): UseMediaUploadReturn {
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  const previewItems = useMemo<MediaItem[]>(() => {
    const images = imageFiles.map((f) => ({
      url: URL.createObjectURL(f),
      type: "image" as const,
      filename: f.name,
    }));
    const video = videoFile
      ? [
          {
            url: URL.createObjectURL(videoFile),
            type: "video" as const,
            filename: videoFile.name,
          },
        ]
      : [];
    return [...images, ...video];
  }, [imageFiles, videoFile]);

  useEffect(() => {
    const urls = previewItems.map((item) => item.url);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewItems]);

  const handleImagesChange = (files: File | File[] | null) => {
    setImageError(null);
    setImageFiles(Array.isArray(files) ? files : files ? [files] : []);
  };

  const handleVideoChange = (file: File | File[] | null) => {
    setVideoError(null);
    setVideoFile(file instanceof File ? file : null);
  };

  const handleMediaChange = (files: File | File[] | null) => {
    const all = Array.isArray(files) ? files : files ? [files] : [];
    const images = all.filter((f) => f.type.startsWith("image/"));
    const videos = all.filter((f) => f.type.startsWith("video/"));

    setImageError(null);
    setVideoError(null);
    setImageFiles(images);

    if (videos.length > 1) {
      setVideoError("Only 1 video allowed — the first video was kept.");
    }
    setVideoFile(videos[0] ?? null);
  };

  const mediaFiles = [...imageFiles, ...(videoFile ? [videoFile] : [])];
  const attachmentsComplete = imageFiles.length > 0 || videoFile !== null;

  return {
    imageFiles,
    videoFile,
    imageError,
    videoError,
    previewItems,
    mediaFiles,
    attachmentsComplete,
    handleImagesChange,
    handleVideoChange,
    handleMediaChange,
    setImageError,
    setVideoError,
  };
}

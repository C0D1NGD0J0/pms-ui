"use client";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import { MediaItem } from "@components/ImageGallery";
import { MediaLightbox } from "@components/MediaLightbox";
import React, { useEffect, useState, useMemo, useRef } from "react";

interface FileInputProps {
  accept: string;
  multiImage?: boolean;
  fileType?: "document" | "image" | "video";
  onChange: (files: File | File[] | null) => void;
  instructionText?: string;
  maxFiles?: number;
  totalSizeAllowed?: number; // in MB
  onError?: (message: string) => void;
  disabled?: boolean;
  resetAfterChange?: boolean;
}

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

const sumSize = (files: File[]) =>
  files.reduce((total, file) => total + file.size, 0);

export function FileInput({
  accept,
  onChange,
  instructionText,
  multiImage = false,
  fileType,
  maxFiles = 5,
  totalSizeAllowed,
  onError,
  disabled = false,
  resetAfterChange = false,
}: FileInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const totalSize = useMemo(() => sumSize(selectedFiles), [selectedFiles]);
  const isImage = (file: File) => file.type.startsWith("image/");

  const previewUrls = useMemo(
    () =>
      selectedFiles.map((f) => (isImage(f) ? URL.createObjectURL(f) : null)),
    [selectedFiles]
  );

  useEffect(() => {
    return () => previewUrls.forEach((url) => url && URL.revokeObjectURL(url));
  }, [previewUrls]);

  const resetInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const updateFiles = (files: File[]) => {
    if (resetAfterChange) {
      setSelectedFiles([]);
      resetInput();
    } else {
      setSelectedFiles(files);
    }
    onChange(
      multiImage ? (files.length > 0 ? files : null) : (files[0] ?? null)
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    const files = multiImage
      ? incoming.slice(0, maxFiles)
      : incoming.slice(0, 1);

    if (totalSizeAllowed && sumSize(files) > totalSizeAllowed * 1024 * 1024) {
      onError?.(`Total file size cannot exceed ${totalSizeAllowed}MB`);
      resetInput();
      return;
    }

    updateFiles(files);
  };

  const handleBrowseClick = () => {
    if (!disabled) fileInputRef.current?.click();
  };

  const handleRemoveFile = (index?: number) => {
    if (multiImage && typeof index === "number") {
      const remaining = selectedFiles.filter((_, i) => i !== index);
      updateFiles(remaining);
    } else {
      setSelectedFiles([]);
      onChange(null);
      resetInput();
    }
  };

  const lightboxItems: MediaItem[] = useMemo(
    () =>
      selectedFiles.reduce<MediaItem[]>((acc, file, i) => {
        if (previewUrls[i]) {
          acc.push({ url: previewUrls[i], type: "image", filename: file.name });
        }
        return acc;
      }, []),
    [selectedFiles, previewUrls]
  );

  const uploadIcon =
    fileType === "image"
      ? "bx-cloud-upload"
      : fileType === "video"
        ? "bx-video"
        : "bx-file";

  return (
    <div
      className={`file-input-container${disabled ? " file-input-disabled" : ""}`}
    >
      <input
        type="file"
        accept={accept}
        ref={fileInputRef}
        multiple={multiImage}
        onChange={handleFileChange}
        disabled={disabled}
        style={{ display: "none" }}
      />

      {totalSizeAllowed && multiImage && (
        <div className="file-size-info">
          <p>
            <strong>Files:</strong> {selectedFiles.length}/{maxFiles} |
            <strong> Total size:</strong> {formatFileSize(totalSize)}/
            {totalSizeAllowed}MB
          </p>
        </div>
      )}

      {selectedFiles.length === 0 ? (
        <div className="file-upload-area">
          <i className={`bx ${uploadIcon}`}></i>
          <p>Select {multiImage ? "files" : "a file"} to upload</p>
          {instructionText && <p className="help-text">{instructionText}</p>}
          <Button
            label="Browse Files"
            onClick={handleBrowseClick}
            className="btn-outline"
            disabled={disabled}
          />
        </div>
      ) : (
        <div className="selected-files">
          {multiImage ? (
            <div className="files-grid">
              {selectedFiles.map((file, index) => (
                <div key={`${file.name}-${index}`} className="file-item">
                  {previewUrls[index] ? (
                    <div
                      className="file-thumbnail"
                      role="button"
                      tabIndex={0}
                      onClick={() => setLightboxIdx(index)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && setLightboxIdx(index)
                      }
                    >
                      <img src={previewUrls[index]} alt={file.name} />
                      <div className="file-thumbnail__zoom">
                        <Icon name="bx-zoom-in" />
                      </div>
                    </div>
                  ) : (
                    <div className="file-icon">
                      <Icon name="bx-file" />
                    </div>
                  )}
                  <div className="file-info">
                    <span className="file-name" title={file.name}>
                      {file.name.length > 15
                        ? `${file.name.substring(0, 15)}...`
                        : file.name}
                    </span>
                    <span className="file-size">
                      ({formatFileSize(file.size)})
                    </span>
                  </div>
                  <Button
                    label=""
                    onClick={() => handleRemoveFile(index)}
                    className="btn-sm btn-rounded btn-primary"
                    icon={<Icon name="bx-x" />}
                    disabled={disabled}
                  />
                </div>
              ))}
              <div className="add-more-files">
                <Button
                  label="Add More"
                  onClick={handleBrowseClick}
                  className="btn-outline btn-sm"
                  disabled={disabled || selectedFiles.length >= maxFiles}
                />
              </div>
            </div>
          ) : (
            <div className="selected-file">
              {previewUrls[0] ? (
                <div
                  className="file-thumbnail"
                  role="button"
                  tabIndex={0}
                  onClick={() => setLightboxIdx(0)}
                  onKeyDown={(e) => e.key === "Enter" && setLightboxIdx(0)}
                >
                  <img src={previewUrls[0]} alt={selectedFiles[0].name} />
                  <div className="file-thumbnail__zoom">
                    <Icon name="bx-zoom-in" />
                  </div>
                </div>
              ) : (
                <div className="file-icon">
                  <Icon name="bx-file" />
                </div>
              )}
              <div className="file-info">
                <span className="file-name">{selectedFiles[0].name}</span>
                <span className="file-size">
                  ({formatFileSize(selectedFiles[0].size)})
                </span>
              </div>
              <Button
                label=""
                onClick={() => handleRemoveFile()}
                className="btn-sm btn-rounded btn-primary"
                icon={<Icon name="bx-x" />}
                disabled={disabled}
              />
            </div>
          )}
        </div>
      )}

      {lightboxIdx !== null && lightboxItems.length > 0 && (
        <MediaLightbox
          items={lightboxItems}
          activeIndex={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onChange={setLightboxIdx}
        />
      )}
    </div>
  );
}

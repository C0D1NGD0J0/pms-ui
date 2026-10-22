"use client";

import Image from "next/image";
import { Icon } from "@components/Icon";
import React, { useState } from "react";
import { UploadStatusBadge } from "@components/Badge";
import { MediaLightbox } from "@components/MediaLightbox";
import { PendingMediaItem } from "@store/pendingMedia.store";
import { IPropertyDocument } from "@interfaces/property.interface";
import { pendingMediaToMediaItems } from "@hooks/useOptimisticMedia";

export interface MediaItem {
  url: string;
  type?: "image" | "video";
  filename?: string;
  thumbnail?: string;
  key?: string;
  uploadedAt?: string;
  uploadedBy?: string;
  _id?: string;
  /** Set on files still being saved (see useOptimisticMedia). */
  uploadStatus?: PendingMediaItem["status"];
}

export interface PropertyImage {
  src: string;
  alt: string;
}

export interface PropertyGalleryProps {
  images?: IPropertyDocument["images"];
  mediaItems?: MediaItem[];
  /** Files still being saved — appended after the saved media with their upload status. */
  pendingMedia?: PendingMediaItem[];
  title?: string;
  layout?: "sidebar" | "grid";
}

/**
 * Presigned URLs contain query params and local previews are blob: URLs — skip the
 * Next.js image optimizer for both.
 */
function isPresignedUrl(url: string): boolean {
  return (
    url.startsWith("blob:") || url.includes("X-Amz-") || url.includes("x-amz-")
  );
}

const uploadStateClass = (item: MediaItem) =>
  item.uploadStatus ? `is-${item.uploadStatus}` : "";

function toMediaItems(
  images: IPropertyDocument["images"] | undefined
): MediaItem[] {
  if (!images) return [];
  return images.map((img) => ({
    url: img.url,
    filename: img.filename,
    type: "image" as const,
  }));
}

export function ImageGallery({
  images,
  mediaItems,
  pendingMedia,
  title,
  layout = "sidebar",
}: PropertyGalleryProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const items: MediaItem[] = [
    ...(mediaItems ?? toMediaItems(images)),
    ...pendingMediaToMediaItems(pendingMedia),
  ];

  if (!items || items.length === 0) return null;

  // ── Sidebar layout (original behaviour) ──────────────────────────────────
  if (layout === "sidebar") {
    const activeItem = items[activeImageIndex] ?? items[0];
    const isVideo = activeItem.type === "video";

    return (
      <div className="sidebar-section">
        {title && <h4>{title}</h4>}
        <div className="sidebar-gallery">
          <div
            className={`sidebar-gallery-main ${uploadStateClass(activeItem)}`}
            role="button"
            tabIndex={0}
            style={{ cursor: "pointer" }}
            onClick={() => setLightboxIdx(activeImageIndex)}
            onKeyDown={(e) =>
              e.key === "Enter" && setLightboxIdx(activeImageIndex)
            }
            aria-label={`View ${activeItem.filename ?? "media"}`}
          >
            {isVideo ? (
              <video
                src={activeItem.url}
                className="sr-gallery-video"
                controls
                preload="metadata"
                playsInline
              />
            ) : (
              <Image
                src={activeItem.url}
                alt={activeItem.filename ?? "media"}
                fill
                sizes="(max-width: 768px) 100vw, 500px"
                style={{ objectFit: "cover" }}
                priority
                unoptimized={isPresignedUrl(activeItem.url)}
              />
            )}
            {activeItem.uploadStatus && (
              <div className="media-upload-overlay">
                <UploadStatusBadge status={activeItem.uploadStatus} />
              </div>
            )}
          </div>
          {items.length > 1 && (
            <div className="sidebar-gallery-thumbnails">
              {items.map((item, index) => (
                <div
                  key={index}
                  className={`sidebar-thumbnail ${index === activeImageIndex ? "active" : ""} ${item.type === "video" ? "sr-gallery-thumb-video" : ""} ${uploadStateClass(item)}`}
                  onClick={() => setActiveImageIndex(index)}
                >
                  {item.type === "video" ? (
                    <>
                      <video
                        src={item.url}
                        width={100}
                        height={75}
                        preload="metadata"
                        style={{
                          width: "100%",
                          height: "75px",
                          objectFit: "cover",
                        }}
                      />
                      <Icon name="bx-play-circle" />
                    </>
                  ) : (
                    <Image
                      src={item.url}
                      alt={item.filename ?? "media"}
                      className="img-responsive"
                      width={100}
                      height={75}
                      unoptimized={isPresignedUrl(item.url)}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <MediaLightbox
          items={items}
          activeIndex={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onChange={setLightboxIdx}
        />
      </div>
    );
  }

  // ── Grid layout — thumbnail grid + lightbox ───────────────────────────────
  return (
    <>
      <div className="media-gallery">
        <div className="media-gallery__grid">
          {items.map((item, idx) => (
            <div
              key={idx}
              className={`media-gallery__thumb ${uploadStateClass(item)}`}
              role="button"
              tabIndex={0}
              aria-label={item.filename ?? `Media ${idx + 1}`}
              onClick={() => setLightboxIdx(idx)}
              onKeyDown={(e) => e.key === "Enter" && setLightboxIdx(idx)}
            >
              {item.type === "video" ? (
                <div className="media-gallery__video-thumb">
                  <video src={item.url} preload="metadata" tabIndex={-1} />
                  <div className="media-gallery__play-icon">
                    <Icon name="bx-play-circle" />
                  </div>
                </div>
              ) : (
                <div className="media-gallery__img-thumb">
                  <Image
                    src={item.url}
                    alt={item.filename ?? `Photo ${idx + 1}`}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    style={{ objectFit: "cover" }}
                    unoptimized={isPresignedUrl(item.url)}
                  />
                </div>
              )}
              {item.uploadStatus && (
                <div className="media-upload-overlay">
                  <UploadStatusBadge status={item.uploadStatus} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <MediaLightbox
        items={items}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChange={setLightboxIdx}
      />
    </>
  );
}

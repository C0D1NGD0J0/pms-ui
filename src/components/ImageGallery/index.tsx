"use client";

import Image from "next/image";
import { Icon } from "@components/Icon";
import React, { useCallback, useEffect, useState } from "react";
import { IPropertyDocument } from "@interfaces/property.interface";

export interface MediaItem {
  url: string;
  type?: "image" | "video";
  filename?: string;
  thumbnail?: string;
  key?: string;
  uploadedAt?: string;
  uploadedBy?: string;
  _id?: string;
}

export interface PropertyImage {
  src: string;
  alt: string;
}

export interface PropertyGalleryProps {
  images?: IPropertyDocument["images"];
  mediaItems?: MediaItem[];
  title?: string;
  /** "sidebar" = original main+thumbnails layout (default).
   *  "grid" = thumbnail grid with lightbox on click. */
  layout?: "sidebar" | "grid";
}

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
  title,
  layout = "sidebar",
}: PropertyGalleryProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const items: MediaItem[] = mediaItems ?? toMediaItems(images);

  const closeLightbox = useCallback(() => setLightboxIdx(null), []);

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (lightboxIdx === null) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft")
        setLightboxIdx((i) => (i! > 0 ? i! - 1 : items.length - 1));
      if (e.key === "ArrowRight")
        setLightboxIdx((i) => (i! < items.length - 1 ? i! + 1 : 0));
    },
    [lightboxIdx, items.length, closeLightbox]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  if (!items || items.length === 0) return null;

  // ── Sidebar layout (original behaviour) ──────────────────────────────────
  if (layout === "sidebar") {
    const activeItem = items[activeImageIndex];
    const isVideo = activeItem.type === "video";

    return (
      <div className="sidebar-section">
        {title && <h4>{title}</h4>}
        <div className="sidebar-gallery">
          <div className="sidebar-gallery-main">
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
                className="img-responsive"
                width={500}
                height={300}
                priority
              />
            )}
          </div>
          {items.length > 1 && (
            <div className="sidebar-gallery-thumbnails">
              {items.map((item, index) => (
                <div
                  key={index}
                  className={`sidebar-thumbnail ${index === activeImageIndex ? "active" : ""} ${item.type === "video" ? "sr-gallery-thumb-video" : ""}`}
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
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Grid layout — thumbnail grid + lightbox ───────────────────────────────
  const lightboxItem = lightboxIdx !== null ? items[lightboxIdx] : null;

  const prevItem = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLightboxIdx((i) => (i! > 0 ? i! - 1 : items.length - 1));
  };
  const nextItem = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLightboxIdx((i) => (i! < items.length - 1 ? i! + 1 : 0));
  };

  return (
    <>
      <div className="media-gallery">
        <div className="media-gallery__grid">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="media-gallery__thumb"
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
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {lightboxIdx !== null && lightboxItem && (
        <div
          className="media-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Media viewer"
          onClick={closeLightbox}
        >
          <button
            className="media-lightbox__close"
            onClick={closeLightbox}
            aria-label="Close"
          >
            <Icon name="bx-x" />
          </button>

          {items.length > 1 && (
            <button
              className="media-lightbox__nav media-lightbox__nav--prev"
              onClick={prevItem}
              aria-label="Previous"
            >
              <Icon name="bx-chevron-left" />
            </button>
          )}

          <div
            className="media-lightbox__content"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxItem.type === "video" ? (
              <video
                key={lightboxItem.url}
                className="media-lightbox__video"
                controls
                autoPlay
                preload="metadata"
              >
                <source src={lightboxItem.url} />
              </video>
            ) : (
              <div className="media-lightbox__img-wrapper">
                <Image
                  src={lightboxItem.url}
                  alt={lightboxItem.filename ?? "media"}
                  fill
                  sizes="100vw"
                  style={{ objectFit: "contain" }}
                  priority
                />
              </div>
            )}
            <p className="media-lightbox__caption">
              {lightboxItem.filename && (
                <span className="media-lightbox__filename">
                  {lightboxItem.filename}
                </span>
              )}
              <span className="media-lightbox__counter">
                {lightboxIdx + 1} / {items.length}
              </span>
            </p>
          </div>

          {items.length > 1 && (
            <button
              className="media-lightbox__nav media-lightbox__nav--next"
              onClick={nextItem}
              aria-label="Next"
            >
              <Icon name="bx-chevron-right" />
            </button>
          )}
        </div>
      )}
    </>
  );
}

"use client";

import Image from "next/image";
import { Icon } from "@components/Icon";
import { useCallback, useEffect } from "react";
import { Button } from "@components/FormElements";
import { MediaItem } from "@components/ImageGallery";

export interface MediaLightboxProps {
  items: MediaItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChange: (idx: number) => void;
}

export function MediaLightbox({
  items,
  activeIndex,
  onClose,
  onChange,
}: MediaLightboxProps) {
  const item = activeIndex !== null ? items[activeIndex] : null;

  const toPrev = useCallback(() => {
    if (activeIndex === null) return;
    onChange(activeIndex > 0 ? activeIndex - 1 : items.length - 1);
  }, [activeIndex, items.length, onChange]);

  const toNext = useCallback(() => {
    if (activeIndex === null) return;
    onChange(activeIndex < items.length - 1 ? activeIndex + 1 : 0);
  }, [activeIndex, items.length, onChange]);

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (activeIndex === null) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") toPrev();
      if (e.key === "ArrowRight") toNext();
    },
    [activeIndex, onClose, toPrev, toNext]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  if (activeIndex === null || !item) return null;

  return (
    <div
      className="media-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Media viewer"
      onClick={onClose}
    >
      <Button
        variant="plain"
        type="button"
        className="media-lightbox__close"
        onClick={onClose}
        aria-label="Close"
      >
        <Icon name="bx-x" />
      </Button>

      {items.length > 1 && (
        <Button
          variant="plain"
          type="button"
          className="media-lightbox__nav media-lightbox__nav--prev"
          onClick={(e) => {
            e.stopPropagation();
            toPrev();
          }}
          aria-label="Previous"
        >
          <Icon name="bx-chevron-left" />
        </Button>
      )}

      <div
        className="media-lightbox__content"
        onClick={(e) => e.stopPropagation()}
      >
        {item.type === "video" ? (
          <video
            key={item.url}
            className="media-lightbox__video"
            controls
            autoPlay
            preload="metadata"
          >
            <source src={item.url} />
          </video>
        ) : (
          <div className="media-lightbox__img-wrapper">
            <Image
              src={item.url}
              alt={item.filename ?? "media"}
              fill
              sizes="100vw"
              style={{ objectFit: "contain" }}
              priority
              unoptimized={
                item.url.startsWith("blob:") || item.url.includes("X-Amz-")
              }
            />
          </div>
        )}
        <p className="media-lightbox__caption">
          {item.filename && (
            <span className="media-lightbox__filename">{item.filename}</span>
          )}
          <span className="media-lightbox__counter">
            {activeIndex + 1} / {items.length}
          </span>
        </p>
      </div>

      {items.length > 1 && (
        <Button
          variant="plain"
          type="button"
          className="media-lightbox__nav media-lightbox__nav--next"
          onClick={(e) => {
            e.stopPropagation();
            toNext();
          }}
          aria-label="Next"
        >
          <Icon name="bx-chevron-right" />
        </Button>
      )}
    </div>
  );
}

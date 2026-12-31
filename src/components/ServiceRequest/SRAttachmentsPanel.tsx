import Image from "next/image";
import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { UploadStatusBadge } from "@components/Badge";
import { ImageGallery } from "@components/ImageGallery";
import { Button, Modal } from "@components/FormElements";
import type { MediaItem } from "@components/ImageGallery";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

const MAX_VISIBLE_THUMBS = 4;

export interface SRAttachmentsPanelProps {
  mediaItems: MediaItem[];
  panelVariant?: "default" | "alt-2";
}

export function SRAttachmentsPanel({
  mediaItems,
  panelVariant = "alt-2",
}: SRAttachmentsPanelProps) {
  const [showGalleryModal, setShowGalleryModal] = useState(false);

  if (mediaItems.length === 0) return null;

  const visibleThumbs = mediaItems.slice(0, MAX_VISIBLE_THUMBS);
  const extraCount = mediaItems.length - MAX_VISIBLE_THUMBS;

  return (
    <>
      <PanelsWrapper>
        <Panel variant={panelVariant}>
          <PanelHeader
            header={{
              title: (
                <>
                  <Icon name="bx-images" /> Attachments ({mediaItems.length})
                </>
              ),
            }}
          />
          <PanelContent>
            <div className="mr-panel-body--compact">
              <div className="tsr-media-grid">
                {visibleThumbs.map((item, i) => (
                  <Button
                    variant="plain"
                    key={i}
                    type="button"
                    className={`tsr-media-thumb ${item.uploadStatus ? `is-${item.uploadStatus}` : ""}`}
                    onClick={() => setShowGalleryModal(true)}
                    title={item.filename ?? `Photo ${i + 1}`}
                  >
                    {item.type === "video" ? (
                      <div className="tsr-media-thumb__video">
                        <Icon name="bx-play-circle" />
                        <span>{item.filename ?? "Video"}</span>
                      </div>
                    ) : (
                      <Image
                        src={item.url}
                        alt={item.filename ?? `Photo ${i + 1}`}
                        width={90}
                        height={90}
                        unoptimized
                      />
                    )}
                    {item.uploadStatus && (
                      <span className="media-upload-overlay">
                        <UploadStatusBadge status={item.uploadStatus} />
                      </span>
                    )}
                  </Button>
                ))}
                {extraCount > 0 && (
                  <Button
                    variant="plain"
                    type="button"
                    className="tsr-media-thumb tsr-media-thumb--more"
                    onClick={() => setShowGalleryModal(true)}
                    title={`View all ${mediaItems.length} attachments`}
                  >
                    +{extraCount} more
                  </Button>
                )}
              </div>
            </div>
          </PanelContent>
        </Panel>
      </PanelsWrapper>

      <Modal
        isOpen={showGalleryModal}
        onClose={() => setShowGalleryModal(false)}
        size="medium"
      >
        <Modal.Header
          title={`Attachments (${mediaItems.length})`}
          onClose={() => setShowGalleryModal(false)}
        />
        <Modal.Content>
          <ImageGallery
            mediaItems={mediaItems}
            title="Attachments"
            layout="grid"
          />
        </Modal.Content>
      </Modal>
    </>
  );
}

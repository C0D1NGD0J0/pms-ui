import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Button, Modal } from "@components/FormElements";
import { DocumentPreview } from "@components/DocumentPreview/DocumentPreview";

interface LeasePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  html?: string;
  isLoading?: boolean;
  onGeneratePreview: () => void;
}

export const LeasePreviewModal: React.FC<LeasePreviewModalProps> = ({
  isOpen,
  onClose,
  html,
  isLoading = false,
  onGeneratePreview,
}) => {
  const t = useTranslations("leases");
  const tc = useTranslations("common.actions");

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="large">
      <Modal.Header title={t("modals.previewTitle")} onClose={onClose} />
      <Modal.Content>
        <div className="lease-preview-modal">
          {!html && !isLoading && (
            <div className="empty-state">
              <Icon name="bx-file" />
              <p>
                Click &quot;Generate Preview&quot; to view the lease agreement.
              </p>
              <Button
                type="button"
                label="Generate Preview"
                onClick={onGeneratePreview}
                className="mt-2"
              />
            </div>
          )}

          {isLoading && (
            <div className="loading-overlay">
              <Icon name="bx-loader-alt" spin />
              <p>Loading preview...</p>
            </div>
          )}

          {html && !isLoading && (
            <div className="preview-container">
              <Button
                type="button"
                label="Refresh Preview"
                onClick={onGeneratePreview}
                className="mb-2"
              />
              <DocumentPreview
                type={"html"}
                content={html}
                renderMode="direct"
                title="Lease Agreement"
              />
            </div>
          )}
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button type="button" label={tc("close")} onClick={onClose} />
      </Modal.Footer>
    </Modal>
  );
};

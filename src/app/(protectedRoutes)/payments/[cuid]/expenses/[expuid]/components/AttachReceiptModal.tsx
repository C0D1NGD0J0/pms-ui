"use client";
import React, { useEffect, useState } from "react";
import { FileInput, Button, Modal } from "@components/FormElements";

// Matches the API's receipt upload limits (diskStorage `receipt.file`)
const RECEIPT_ACCEPT = "image/jpeg,image/png,image/webp,.pdf";
const RECEIPT_MAX_MB = 10;

interface AttachReceiptModalProps {
  isOpen: boolean;
  hasReceipt: boolean;
  isUploading: boolean;
  onClose: () => void;
  onUpload: (file: File) => void;
  onError: (message: string) => void;
}

export const AttachReceiptModal: React.FC<AttachReceiptModalProps> = ({
  isOpen,
  hasReceipt,
  isUploading,
  onClose,
  onUpload,
  onError,
}) => {
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!isOpen) setFile(null);
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium">
      <Modal.Header
        title={hasReceipt ? "Replace Receipt" : "Attach Receipt"}
        onClose={onClose}
      />
      <Modal.Content>
        <div className="modal-body">
          {hasReceipt && (
            <p>The new file replaces the receipt currently attached.</p>
          )}
          <FileInput
            accept={RECEIPT_ACCEPT}
            fileType="document"
            totalSizeAllowed={RECEIPT_MAX_MB}
            instructionText={`JPG, PNG, WEBP or PDF, up to ${RECEIPT_MAX_MB}MB`}
            onChange={(picked) =>
              setFile(Array.isArray(picked) ? (picked[0] ?? null) : picked)
            }
            onError={onError}
            disabled={isUploading}
          />
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Cancel"
          className="btn-outline"
          onClick={onClose}
          disabled={isUploading}
        />
        <Button
          label={isUploading ? "Uploading..." : "Upload Receipt"}
          className="btn-primary"
          onClick={() => file && onUpload(file)}
          disabled={!file || isUploading}
          loading={isUploading}
        />
      </Modal.Footer>
    </Modal>
  );
};

"use client";

import { Icon } from "@components/Icon";
import React, { useCallback, useState } from "react";
import { Button, Modal } from "@components/FormElements";

interface ExternalLinkState {
  url: string;
  domain: string;
}

interface OpenExternalOptions {
  skipConfirm?: boolean;
}

const TRUSTED_PATTERNS = [
  /\.amazonaws\.com\//,
  /\.s3\./,
  /\.cloudfront\.net\//,
  /^blob:/,
  /^data:/,
];

function isTrustedUrl(url: string): boolean {
  if (url.startsWith("/") || url.startsWith(window.location.origin)) {
    return true;
  }

  return TRUSTED_PATTERNS.some((pattern) => pattern.test(url));
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function openInNewTab(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

export function useExternalLink() {
  const [pending, setPending] = useState<ExternalLinkState | null>(null);

  const openExternal = useCallback(
    (url: string, options?: OpenExternalOptions) => {
      if (!url) return;

      if (options?.skipConfirm || isTrustedUrl(url)) {
        openInNewTab(url);
        return;
      }

      setPending({ url, domain: extractDomain(url) });
    },
    []
  );

  const handleConfirm = useCallback(() => {
    if (pending) {
      openInNewTab(pending.url);
      setPending(null);
    }
  }, [pending]);

  const handleCancel = useCallback(() => {
    setPending(null);
  }, []);

  const ExternalLinkModal = (
    <Modal isOpen={!!pending} onClose={handleCancel} size="small">
      <Modal.Header title="Leaving PropertyDesk" onClose={handleCancel} />
      <Modal.Content>
        <div className="external-link-confirm">
          <div className="external-link-confirm__icon">
            <Icon name="bx-link-external" size={32} />
          </div>
          <p className="external-link-confirm__message">
            You are about to open an external link. This will take you away from
            PropertyDesk.
          </p>
          <div className="external-link-confirm__url">
            <Icon name="bx-globe" size={14} />
            <span>{pending?.domain}</span>
          </div>
        </div>
      </Modal.Content>
      <Modal.Footer>
        <Button
          type="button"
          label="Cancel"
          className="btn btn-default"
          onClick={handleCancel}
        />
        <Button
          type="button"
          label="Open Link"
          className="btn btn-primary"
          icon={<Icon name="bx-link-external" />}
          onClick={handleConfirm}
        />
      </Modal.Footer>
    </Modal>
  );

  return { openExternal, ExternalLinkModal };
}

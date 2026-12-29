"use client";
import Image from "next/image";
import DOMPurify from "dompurify";
import { Icon } from "@components/Icon";
import React, { useCallback, useState, useMemo } from "react";

import { DocumentPreviewProps, RenderMode } from "./interface";
import {
  getSandboxAttributes,
  getOptimalRenderMode,
  resolveContent,
  isExternalUrl,
  validateUrl,
  isImageFile,
  isPdfFile,
} from "./utils/contentResolver";

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({
  type,
  renderMode,
  content,
  url,
  isExternalUrl: forceExternal,
  allowExternalContent = true,
  className = "",
  height = "600px",
  width = "100%",
  title,
  fallbackContent,
  onLoad,
  onLoadError,
}) => {
  // Determine if URL is external
  const external = useMemo(() => {
    if (forceExternal !== undefined) return forceExternal;
    return url ? isExternalUrl(url) : false;
  }, [url, forceExternal]);

  const contentIsPdf =
    type === "pdf" || (!!url && isPdfFile(url.split("/").pop() || ""));

  // Use optimal render mode for external PDFs
  const optimalRenderMode = useMemo(() => {
    return getOptimalRenderMode(type, external, renderMode) as RenderMode;
  }, [type, external, renderMode]);

  const [currentRenderMode, setCurrentRenderMode] =
    useState<RenderMode>(optimalRenderMode);
  const [hasError, setHasError] = useState(false);

  // Validate URL if provided
  const urlValid = useMemo(() => {
    if (!url) return true;
    return validateUrl(url, allowExternalContent);
  }, [url, allowExternalContent]);

  // Resolve content synchronously
  const resolvedContent = useMemo(() => {
    if (!urlValid) {
      return "";
    }
    const resolved = resolveContent(type, content, url);

    // For HTML content in iframe mode, create a blob URL
    if (type === "html" && currentRenderMode === "iframe" && content && !url) {
      const blob = new Blob([resolved], { type: "text/html" });
      return URL.createObjectURL(blob);
    }

    return resolved;
  }, [type, content, url, urlValid, currentRenderMode]);

  const contentIsImage =
    type === "image" || (!!url && isImageFile(url.split("/").pop() || ""));

  // PDF fallback chain: iframe -> embed -> object -> download link
  const pdfFallbackChain: RenderMode[] = ["iframe", "embed", "object"];

  // Handle load events
  const handleLoad = () => {
    setHasError(false);
    onLoad?.();
  };

  const handleLoadError = useCallback(
    (err: Error) => {
      if (contentIsPdf && !hasError) {
        const currentIndex = pdfFallbackChain.indexOf(currentRenderMode);
        const nextMode = pdfFallbackChain[currentIndex + 1];

        if (nextMode) {
          setCurrentRenderMode(nextMode);
          setHasError(false);
          return;
        }
      }

      setHasError(true);
      onLoadError?.(err);
    },
    [contentIsPdf, hasError, currentRenderMode, pdfFallbackChain, onLoadError]
  );

  // For external PDFs, set a timeout to detect iframe loading issues
  React.useEffect(() => {
    if (currentRenderMode === "iframe" && external && contentIsPdf) {
      const timer = setTimeout(() => {
        // Auto-fallback to object for external PDFs that don't load in iframe
        handleLoadError(new Error("Iframe load timeout for external PDF"));
      }, 3000); // 3 second timeout

      return () => clearTimeout(timer);
    }
  }, [currentRenderMode, external, contentIsPdf, handleLoadError]);

  // Cleanup blob URL when component unmounts or content changes
  React.useEffect(() => {
    return () => {
      if (
        type === "html" &&
        currentRenderMode === "iframe" &&
        content &&
        !url &&
        resolvedContent &&
        resolvedContent.startsWith("blob:")
      ) {
        URL.revokeObjectURL(resolvedContent);
      }
    };
  }, [resolvedContent, type, currentRenderMode, content, url]);

  if (external && !allowExternalContent) {
    return (
      <div
        className={`document-preview error ${className}`}
        style={{ height, width }}
      >
        <div className="error-message">
          <p>External content is not allowed</p>
        </div>
      </div>
    );
  }

  if (!resolvedContent) {
    const fallback = fallbackContent ? (
      <div
        dangerouslySetInnerHTML={{
          __html: DOMPurify.sanitize(fallbackContent),
        }}
      />
    ) : (
      <div className="error-message">
        <p>No content provided</p>
      </div>
    );

    return (
      <div
        className={`document-preview error ${className}`}
        style={{ height, width }}
      >
        {fallback}
      </div>
    );
  }

  const renderContent = () => {
    // If all PDF rendering methods failed, show unavailable message
    if (hasError && contentIsPdf) {
      return (
        <div className="pdf-fallback">
          <Icon name="bx-file-blank" className="pdf-fallback__icon" />
          <h4 className="pdf-fallback__title">PDF Preview Unavailable</h4>
          <p className="pdf-fallback__message">
            This PDF cannot be displayed at the moment. Please try again later.
          </p>
        </div>
      );
    }

    switch (currentRenderMode) {
      case "image":
        return (
          <Image
            src={resolvedContent}
            alt={title || "Preview"}
            width={0}
            height={0}
            sizes="100vw"
            priority
            unoptimized
            onLoad={handleLoad}
            onError={() => handleLoadError(new Error("Failed to load image"))}
            style={{
              width: "auto",
              height: "auto",
              maxWidth: "100%",
              maxHeight: "100%",
              objectFit: contentIsImage ? "contain" : "cover",
            }}
          />
        );

      case "direct":
        return (
          <div
            className="direct-content"
            style={{ height, width, overflow: "auto" }}
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(resolvedContent),
            }}
          />
        );

      case "embed":
        return (
          <embed
            src={resolvedContent}
            type={contentIsPdf ? "application/pdf" : undefined}
            width={width}
            height={height}
            onLoad={handleLoad}
            onError={() =>
              handleLoadError(new Error("Failed to load embedded content"))
            }
          />
        );

      case "object":
        // For external PDFs, use Google Docs viewer as it handles CORS better
        if (external && contentIsPdf) {
          const googleDocsUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(
            resolvedContent
          )}`;
          return (
            <iframe
              src={googleDocsUrl}
              width={width}
              height={height}
              title={title || "Document Preview"}
              onLoad={handleLoad}
              onError={() =>
                handleLoadError(new Error("Failed to load Google Docs viewer"))
              }
              style={{ border: "none" }}
            />
          );
        }

        // For local PDFs, use object element
        return (
          <object
            data={resolvedContent}
            type={contentIsPdf ? "application/pdf" : undefined}
            width={width}
            height={height}
            onLoad={handleLoad}
            onError={() =>
              handleLoadError(new Error("Failed to load object content"))
            }
          >
            <p>This PDF cannot be displayed in your browser.</p>
          </object>
        );

      case "iframe":
        return (
          <iframe
            src={resolvedContent}
            width={width}
            height={height}
            title={title || "Document Preview"}
            sandbox={getSandboxAttributes(type, external)}
            onLoad={handleLoad}
            onError={() =>
              handleLoadError(new Error("Failed to load iframe content"))
            }
            style={{ border: "none" }}
          />
        );

      default:
        return (
          <div className="unsupported-mode">
            <p>Unsupported render mode: {currentRenderMode}</p>
          </div>
        );
    }
  };

  return (
    <div
      className={`document-preview ${
        type === "image" ? "document-preview--image" : ""
      } ${className}`}
      style={renderMode === "image" ? { width: "100%" } : { height, width }}
    >
      {renderContent()}
    </div>
  );
};

"use client";

import { useEffect } from "react";
import { Icon } from "@components/Icon";
import "@styles/main.scss";
import * as Sentry from "@sentry/nextjs";
import { reloadOnChunkLoadError } from "@utils/chunkLoadError";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// NOTE: global-error replaces the entire root layout including
// NextIntlClientProvider, so useTranslations is NOT available here.
// Strings are intentionally hardcoded as a last-resort fallback.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    if (reloadOnChunkLoadError(error)) return;
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <link
          href="https://unpkg.com/boxicons@2.1.2/css/boxicons.min.css"
          rel="stylesheet"
        />
      </head>
      <body className="global-error-body">
        <div className="error-page__card">
          <Icon name="bx-error-circle" className="error-page__icon" />
          <span className="error-page__badge">Critical Error</span>
          <h1 className="error-page__heading">Something went terribly wrong</h1>
          <p className="error-page__message">
            A critical error has occurred in the application. Please try
            reloading the page. If the problem persists, contact support.
          </p>
          {error.message && (
            <details className="error-page__details">
              <summary>Error details</summary>
              <p>{error.message}</p>
              {error.digest && <p>Error ID: {error.digest}</p>}
            </details>
          )}
          <div className="error-page__actions">
            <button
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              <Icon name="bx-refresh" />
              <span>Try again</span>
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import "@styles/main.scss";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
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
          <i className="bx bx-error-circle error-page__icon"></i>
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
            <button className="btn btn-primary" onClick={reset}>
              <i className="bx bx-refresh"></i>
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

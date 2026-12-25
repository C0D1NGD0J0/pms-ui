"use client";

import Link from "next/link";
import { Icon } from "@components/Icon";
import React, { useEffect } from "react";
import { Button } from "@components/FormElements";
import { reloadOnChunkLoadError } from "@utils/chunkLoadError";

export default function Error({
  error,
  reset, // eslint-disable-line @typescript-eslint/no-unused-vars
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (reloadOnChunkLoadError(error)) return;
    console.error(error);
  }, [error]);

  return (
    <div className="error-page">
      <div className="error-page__card">
        <Icon name="bx-error-circle" className="error-page__icon" />
        <span className="error-page__badge">Error</span>
        <h2 className="error-page__heading">Something went wrong</h2>
        <p className="error-page__message">
          The page encountered an unexpected error. This may be caused by the
          server being temporarily unavailable. Please try again or return to
          the dashboard.
        </p>
        <div className="error-page__actions">
          <Button
            className="btn-primary"
            onClick={() => window.location.reload()}
            icon={<Icon name="bx-refresh" />}
            label="Try again"
          />
          <Link href="/dashboard" className="btn btn-outline">
            <Icon name="bx-home-alt" />
            Back to Dashboard
          </Link>
        </div>
        {error.message && (
          <details className="error-page__details">
            <summary>Error details</summary>
            <p>{error.message}</p>
            {error.digest && <p>Error ID: {error.digest}</p>}
          </details>
        )}
      </div>
    </div>
  );
}

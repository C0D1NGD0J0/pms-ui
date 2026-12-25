"use client";

import Link from "next/link";
import { Icon } from "@components/Icon";
import * as Sentry from "@sentry/nextjs";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import React, { useEffect, useState } from "react";
import { reloadOnChunkLoadError } from "@utils/chunkLoadError";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function Error({ error, reset }: ErrorProps) {
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    if (reloadOnChunkLoadError(error)) return;
    Sentry.captureException(error);
  }, [error]);

  const handleRetry = () => {
    setIsRetrying(true);
    window.location.reload();
  };

  if (isRetrying) {
    return <Loading size="regular" description="Retrying..." />;
  }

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
            onClick={handleRetry}
            icon={<Icon name="bx-refresh" />}
            label="Try again"
          />
          <Link href="/dashboard" className="btn btn-outline">
            <Icon name="bx-home-alt" />
            Back to Dashboard
          </Link>
        </div>
        {process.env.NODE_ENV === "development" && error.message && (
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

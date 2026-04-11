"use client";

import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import React, { useEffect } from "react";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <ModernAuthLayout
      brandContent={
        <AuthBrandPanel>
          <i className="bx bx-error-circle auth-brand-panel__icon"></i>
          <h1 className="auth-brand-panel__title">Oops!</h1>
          <p className="auth-brand-panel__subtitle">
            Something unexpected happened. We&apos;re sorry for the
            inconvenience — let&apos;s get you back on track.
          </p>
          <ul className="auth-brand-panel__features">
            <li className="auth-brand-panel__feature">
              <i className="bx bx-check-circle"></i>
              <span>Your data is safe and secure</span>
            </li>
            <li className="auth-brand-panel__feature">
              <i className="bx bx-check-circle"></i>
              <span>Try again to reload the page</span>
            </li>
            <li className="auth-brand-panel__feature">
              <i className="bx bx-check-circle"></i>
              <span>Navigate back to the dashboard</span>
            </li>
          </ul>
        </AuthBrandPanel>
      }
    >
      <AuthFormPanel title="Something went wrong">
        <div className="error-form-content">
          <i className="bx bx-error-circle error-form-content__icon"></i>
          <p className="error-form-content__message">
            An unexpected error occurred. This may be caused by the server being
            temporarily unavailable. Please try again or return to the
            dashboard.
          </p>
          {process.env.NODE_ENV === "development" && error.message && (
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
            <Link href="/dashboard" className="btn btn-outline">
              <i className="bx bx-home-alt"></i>
              Back to Dashboard
            </Link>
          </div>
        </div>
      </AuthFormPanel>
    </ModernAuthLayout>
  );
}

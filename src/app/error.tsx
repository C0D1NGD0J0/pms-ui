"use client";

import Link from "next/link";
import { Icon } from "@components/Icon";
import * as Sentry from "@sentry/nextjs";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import React, { useEffect, useState } from "react";
import { reloadOnChunkLoadError } from "@utils/chunkLoadError";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function Error({ error, reset }: ErrorProps) {
  const t = useTranslations("errors.page");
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
    <ModernAuthLayout
      brandContent={
        <AuthBrandPanel>
          <Icon name="bx-error-circle" className="auth-brand-panel__icon" />
          <h1 className="auth-brand-panel__title">{t("brandTitle")}</h1>
          <p className="auth-brand-panel__subtitle">{t("brandSubtitle")}</p>
          <ul className="auth-brand-panel__features">
            <li className="auth-brand-panel__feature">
              <Icon name="bx-check-circle" />
              <span>{t("dataSafe")}</span>
            </li>
            <li className="auth-brand-panel__feature">
              <Icon name="bx-check-circle" />
              <span>{t("tryReload")}</span>
            </li>
            <li className="auth-brand-panel__feature">
              <Icon name="bx-check-circle" />
              <span>{t("navigateBack")}</span>
            </li>
          </ul>
        </AuthBrandPanel>
      }
    >
      <AuthFormPanel title={t("title")}>
        <div className="error-form-content">
          <Icon name="bx-error-circle" className="error-form-content__icon" />
          <p className="error-form-content__message">{t("message")}</p>
          {process.env.NODE_ENV === "development" && error.message && (
            <details className="error-page__details">
              <summary>Error details</summary>
              <p>{error.message}</p>
              {error.digest && <p>Error ID: {error.digest}</p>}
            </details>
          )}
          <div className="error-page__actions">
            <Button
              className="btn-primary"
              onClick={handleRetry}
              icon={<Icon name="bx-refresh" />}
              label={t("tryAgain")}
            />
            <Link href="/dashboard" className="btn btn-outline">
              <Icon name="bx-home-alt" />
              {t("backToDashboard")}
            </Link>
          </div>
        </div>
      </AuthFormPanel>
    </ModernAuthLayout>
  );
}

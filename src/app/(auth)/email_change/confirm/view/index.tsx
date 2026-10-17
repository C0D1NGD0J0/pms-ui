import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements/";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";

interface EmailChangeConfirmViewProps {
  token: string | null;
  handleConfirm: () => void;
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
  errorMessage: string | null;
}

export function EmailChangeConfirmView({
  token,
  handleConfirm,
  isPending,
  isSuccess,
  isError,
  errorMessage,
}: EmailChangeConfirmViewProps) {
  const t = useTranslations("emailChange.confirm");

  if (!token) {
    return <Loading description={t("brokenLink")} />;
  }

  return (
    <ModernAuthLayout
      brandContent={
        <AuthBrandPanel>
          <Icon name="bx-envelope" className="auth-brand-panel__icon" />
          <h1 className="auth-brand-panel__title">
            {isSuccess ? t("successTitle") : t("title")}
          </h1>
          <p className="auth-brand-panel__subtitle">{t("subtitle")}</p>
        </AuthBrandPanel>
      }
    >
      {isSuccess ? (
        <AuthFormPanel>
          <div className="auth-success-panel">
            <div className="auth-success-panel__icon-wrapper">
              <Icon
                name="bx-check-circle"
                className="auth-success-panel__icon"
              />
            </div>
            <h2 className="auth-success-panel__title">{t("successTitle")}</h2>
            <p className="auth-success-panel__subtitle">
              {t("successMessage")}
            </p>
            <Link href="/login" className="btn btn-primary btn-block">
              <Icon name="bx-log-in" /> {t("signIn")}
            </Link>
          </div>
        </AuthFormPanel>
      ) : (
        <AuthFormPanel title={t("title")} subtitle={t("description")}>
          {isError && (
            <Banner
              type="error"
              icon="bx-error-circle"
              title={t("failedTitle")}
              description={errorMessage || t("failedMessage")}
            />
          )}
          <Button
            type="button"
            className="btn btn-primary btn-block"
            label={isPending ? t("confirmingBtn") : t("confirmBtn")}
            onClick={handleConfirm}
            disabled={isPending}
          />
        </AuthFormPanel>
      )}
    </ModernAuthLayout>
  );
}

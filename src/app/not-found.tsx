"use client";

import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { useAuth } from "@store/auth.store";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";

const Custom404 = () => {
  const t = useTranslations("errors.notFound");
  const { user } = useAuth();
  const { isTenant, isVendor } = useUnifiedPermissions();

  const cuid = user?.client?.cuid ?? "";
  const uid = user?.uid ?? "";
  const vendorUid = user?.vendorInfo?.vuid ?? uid;

  let dashboardHref = "/dashboard";
  if (isTenant && cuid && uid) {
    dashboardHref = `/tenants/${cuid}/${uid}/dashboard`;
  } else if (isVendor && cuid && vendorUid) {
    dashboardHref = `/vendors/${cuid}/${vendorUid}/dashboard`;
  }

  return (
    <ModernAuthLayout
      brandContent={
        <AuthBrandPanel>
          <Icon name="bx-compass" className="auth-brand-panel__icon" />
          <h1 className="auth-brand-panel__title">{t("brandTitle")}</h1>
          <p className="auth-brand-panel__subtitle">
            {t("brandSubtitle")}
          </p>
          <ul className="auth-brand-panel__features">
            <li className="auth-brand-panel__feature">
              <Icon name="bx-search-alt" />
              <span>{t("tipCheckUrl")}</span>
            </li>
            <li className="auth-brand-panel__feature">
              <Icon name="bx-link-external" />
              <span>{t("tipMoved")}</span>
            </li>
            <li className="auth-brand-panel__feature">
              <Icon name="bx-home-alt" />
              <span>{t("tipDashboard")}</span>
            </li>
          </ul>
        </AuthBrandPanel>
      }
    >
      <AuthFormPanel>
        <div className="not-found-panel">
          <Icon name="bx-error-circle" className="not-found-panel__icon" />
          <h1 className="not-found-panel__title">{t("title")}</h1>
          <p className="not-found-panel__message">{t("message")}</p>
          <Link href={dashboardHref} className="btn btn-primary btn-full-width">
            <Icon name="bx-home-alt" />
            {t("backToDashboard")}
          </Link>
        </div>
      </AuthFormPanel>
    </ModernAuthLayout>
  );
};

export default Custom404;

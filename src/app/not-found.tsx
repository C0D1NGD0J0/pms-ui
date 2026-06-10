"use client";

import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";

const Custom404 = () => {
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
          <h1 className="auth-brand-panel__title">Took a Wrong Turn?</h1>
          <p className="auth-brand-panel__subtitle">
            This page doesn&apos;t exist or may have been moved. Here are a few
            things that might help:
          </p>
          <ul className="auth-brand-panel__features">
            <li className="auth-brand-panel__feature">
              <Icon name="bx-search-alt" />
              <span>Double-check the URL for any typos</span>
            </li>
            <li className="auth-brand-panel__feature">
              <Icon name="bx-link-external" />
              <span>The page may have been moved or renamed</span>
            </li>
            <li className="auth-brand-panel__feature">
              <Icon name="bx-home-alt" />
              <span>Head back to your dashboard to continue</span>
            </li>
          </ul>
        </AuthBrandPanel>
      }
    >
      <AuthFormPanel>
        <div className="not-found-panel">
          <Icon name="bx-error-circle" className="not-found-panel__icon" />
          <h1 className="not-found-panel__title">404 — Page Not Found</h1>
          <p className="not-found-panel__message">
            The page you&apos;re looking for may have been moved, deleted, or
            doesn&apos;t exist. Check the URL or navigate back to a familiar
            location.
          </p>
          <Link href={dashboardHref} className="btn btn-primary btn-full-width">
            <Icon name="bx-home-alt" />
            Back to Dashboard
          </Link>
        </div>
      </AuthFormPanel>
    </ModernAuthLayout>
  );
};

export default Custom404;

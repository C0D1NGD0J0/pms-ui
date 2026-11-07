"use client";

import React from "react";
import { useTranslations } from "next-intl";

export function Footer() {
  const t = useTranslations("common.legal");

  return (
    <footer className="footer">
      <p>&copy; {new Date().getFullYear()} Property Management Application</p>
      <p className="footer__notice">{t("nonDiscrimination")}</p>
      <p className="footer__links">
        <a href="/terms" target="_blank" rel="noopener noreferrer">
          {t("terms")}
        </a>
        <span aria-hidden="true">&middot;</span>
        <a href="/privacy" target="_blank" rel="noopener noreferrer">
          {t("privacy")}
        </a>
      </p>
    </footer>
  );
}

"use client";
import React from "react";
import { Link } from "@components/Link";
import { useTranslations } from "next-intl";

export function Footer() {
  const t = useTranslations("common.legal");

  return (
    <footer className="footer">
      <p>&copy; {new Date().getFullYear()} Property Management Application</p>
      <p className="footer__notice">{t("nonDiscrimination")}</p>
      <p className="footer__links">
        <Link
          href="/terms"
          target="_blank"
          rel="noopener noreferrer"
          prefetch={false}
        >
          {t("terms")}
        </Link>
        <span aria-hidden="true">&middot;</span>
        <Link
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          prefetch={false}
        >
          {t("privacy")}
        </Link>
      </p>
    </footer>
  );
}

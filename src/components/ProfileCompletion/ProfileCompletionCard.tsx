"use client";

import Link from "next/link";
import { useAuth } from "@src/store";
import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useDraggable } from "@hooks/useDraggable";
import {
  useProfileCompletion,
  ICompletionSection,
} from "@hooks/useProfileCompletion";

const STEP_LINKS: Record<
  string,
  { href: (cuid: string) => string; icon: string }
> = {
  subscription: {
    href: (cuid) => `/client/${cuid}/account_settings?activeTab=subscription`,
    icon: "bx-credit-card",
  },
  identityVerification: {
    href: (cuid) => `/client/${cuid}/account_settings?activeTab=profile`,
    icon: "bx-shield-quarter",
  },
  property: {
    href: (cuid) => `/properties/${cuid}/new`,
    icon: "bx-building-house",
  },
  unit: { href: (cuid) => `/properties/${cuid}`, icon: "bx-door-open" },
  paymentGateway: {
    href: (cuid) => `/client/${cuid}/account_settings?activeTab=payment`,
    icon: "bx-wallet",
  },
  payoutBank: {
    href: (cuid) => `/client/${cuid}/account_settings?activeTab=payment`,
    icon: "bx-bank",
  },
  staff: { href: (cuid) => `/users/${cuid}`, icon: "bx-group" },
  vendor: { href: (cuid) => `/users/${cuid}/vendors`, icon: "bx-wrench" },
  tenant: { href: (cuid) => `/users/${cuid}`, icon: "bx-user" },
  tenantPayment: {
    href: (cuid) => `/users/${cuid}`,
    icon: "bx-credit-card-alt",
  },
  lease: { href: (cuid) => `/leases/${cuid}`, icon: "bx-file" },
};

const SETUP_SECTION_KEYS = ["accountSetup", "teamSetup", "tenantSetup"];

const SECTION_ICONS: Record<string, string> = {
  accountSetup: "bx-cog",
  teamSetup: "bx-group",
  tenantSetup: "bx-home",
  core: "bx-user",
  employee: "bx-briefcase",
  tenant: "bx-id-card",
  enterprise: "bx-buildings",
};

const SetupSection: React.FC<{
  section: ICompletionSection;
  cuid: string;
  defaultExpanded?: boolean;
}> = ({ section, cuid, defaultExpanded = false }) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const isComplete = section.completedFields === section.totalFields;

  return (
    <div
      className={`setup-section ${isComplete ? "setup-section--complete" : ""}`}
    >
      <button
        type="button"
        className="setup-section__header"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="setup-section__header-left">
          <Icon name={SECTION_ICONS[section.key] || "bx-list-check"} />
          <span className="setup-section__title">{section.label}</span>
        </div>
        <div className="setup-section__header-right">
          <span className="setup-section__count">
            {section.completedFields}/{section.totalFields}
          </span>
          <Icon name={expanded ? "bx-chevron-up" : "bx-chevron-down"} />
        </div>
      </button>

      {expanded && (
        <ul className="setup-section__steps">
          {section.fields.map((field) => {
            const link = STEP_LINKS[field.key];
            const content = (
              <>
                <span
                  className={`setup-step__check ${field.filled ? "setup-step__check--done" : ""}`}
                >
                  <Icon name={field.filled ? "bx-check-circle" : "bx-circle"} />
                </span>
                <span
                  className={`setup-step__label ${field.filled ? "setup-step__label--done" : ""}`}
                >
                  {field.label}
                </span>
              </>
            );

            return (
              <li key={field.key} className="setup-step">
                {!field.filled && link ? (
                  <Link href={link.href(cuid)} className="setup-step__link">
                    {content}
                    <Icon
                      name="bx-right-arrow-alt"
                      className="setup-step__arrow"
                    />
                  </Link>
                ) : (
                  <div className="setup-step__static">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/**
 * Floating setup widget — fixed to bottom-right corner of the app.
 * Click the FAB to expand the checklist panel.
 * Self-hides when everything is 100% complete.
 */
export const ProfileCompletionCard: React.FC = () => {
  const { user } = useAuth();
  const { data, isLoading } = useProfileCompletion();
  const [open, setOpen] = useState(false);
  const { position, didDrag, onPointerDown } = useDraggable({
    storageKey: "setupWidgetPosition",
    defaultPosition: { x: 16, y: 160 },
    axis: "vertical",
  });
  const cuid = user?.client?.cuid ?? "";

  if (isLoading || !data || data.percent >= 100) return null;

  const totalSteps = data.sections.reduce((a, s) => a + s.totalFields, 0);
  const completedSteps = data.sections.reduce(
    (a, s) => a + s.completedFields,
    0
  );
  const incompleteSections = data.sections.filter(
    (s) => s.completedFields < s.totalFields
  );
  const hasSetupSteps = data.sections.some((s) =>
    SETUP_SECTION_KEYS.includes(s.key)
  );

  return (
    <div
      className="setup-widget"
      style={{ right: position.x, bottom: position.y }}
    >
      {/* Floating action button — draggable */}
      <button
        type="button"
        className={`setup-widget__fab ${open ? "setup-widget__fab--active" : ""}`}
        onPointerDown={onPointerDown}
        onClick={() => {
          if (!didDrag.current) setOpen((v) => !v);
        }}
        aria-label="Setup checklist"
      >
        {open ? (
          <i className="bx bx-x" />
        ) : (
          <>
            <i className="bx bx-list-check" />
            <span className="setup-widget__fab-badge">
              {completedSteps}/{totalSteps}
            </span>
          </>
        )}
      </button>

      {/* Panel */}
      {open && (
        <>
          <div
            className="setup-widget__backdrop"
            onClick={() => setOpen(false)}
          />
          <div className="setup-widget__panel">
            <div className="setup-widget__panel-header">
              <div>
                <h3 className="setup-widget__panel-title">
                  {hasSetupSteps
                    ? "Set Up Your Account"
                    : "Complete Your Profile"}
                </h3>
                <p className="setup-widget__panel-subtitle">
                  {completedSteps} of {totalSteps} steps complete
                </p>
              </div>
              <span className="setup-widget__panel-percent">
                {data.percent}%
              </span>
            </div>

            <div className="setup-widget__panel-bar">
              <div
                className="setup-widget__panel-bar-fill"
                style={{ width: `${data.percent}%` }}
              />
            </div>

            <div className="setup-widget__panel-body">
              {incompleteSections.map((section, idx) => (
                <SetupSection
                  key={section.key}
                  section={section}
                  cuid={cuid}
                  defaultExpanded={idx === 0}
                />
              ))}
            </div>

            {!hasSetupSteps && user?.uid && (
              <div className="setup-widget__panel-footer">
                <Link
                  href={`/profile/${user.uid}/edit`}
                  className="btn btn-outline btn-sm"
                >
                  Fill in missing fields
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

"use client";

import { Icon } from "@components/Icon";
import { useLogout } from "@hooks/useLogout";
import { Loading } from "@components/Loading";
import { userService } from "@services/users";
import React, { useEffect, useState } from "react";
import { getApiErrorMessage } from "@utils/helpers";
import { useNotification } from "@hooks/useNotification";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FormInput, FormLabel, Button, Modal } from "@components/FormElements";

interface AccountDeletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  cuid: string;
  uid: string;
}

const BLOCKER_ICONS: Record<string, string> = {
  account_owner: "bx-shield",
  active_leases: "bx-file",
  managed_active_leases: "bx-building-house",
};

const CONSEQUENCES = [
  { icon: "bx-transfer", text: "Properties you manage will be reassigned" },
  { icon: "bx-group", text: "You will be removed from all staff assignments" },
  {
    icon: "bx-user-x",
    text: "Your personal data will be permanently anonymised",
  },
  {
    icon: "bx-envelope",
    text: "Your email will be replaced with an anonymous placeholder",
  },
  { icon: "bx-image", text: "Your profile photo will be deleted" },
  { icon: "bx-log-out", text: "All active sessions will be terminated" },
  { icon: "bx-block", text: "You will no longer be able to log in" },
];

export function AccountDeletionModal({
  isOpen,
  onClose,
  cuid,
  uid,
}: AccountDeletionModalProps) {
  const logout = useLogout();
  const { openNotification } = useNotification();
  const [step, setStep] = useState<1 | 2>(1);
  const [confirmEmail, setConfirmEmail] = useState("");

  const {
    data: preflight,
    isLoading: isPreflightLoading,
    error: preflightError,
  } = useQuery({
    queryKey: ["dsar-preflight", cuid, uid],
    queryFn: () => userService.dsarPreflight(cuid, uid),
    enabled: isOpen && !!cuid && !!uid,
    staleTime: 0,
  });

  const blockers = preflight?.blockers ?? [];
  const hasBlockers = blockers.length > 0;
  const userEmail = preflight?.userEmail || "";

  const { mutate: exportData, isPending: isExporting } = useMutation({
    mutationFn: () => userService.dsarExport(cuid, uid),
    onSuccess: (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `my-data-export-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      openNotification(
        "success",
        "Data Exported",
        "Your data has been downloaded."
      );
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Export Failed",
        getApiErrorMessage(error, "Failed to export your data.")
      );
    },
  });

  const { mutate: anonymise, isPending: isAnonymising } = useMutation({
    mutationFn: () => userService.dsarAnonymise(cuid, uid),
    onSuccess: async () => {
      openNotification(
        "success",
        "Account Deleted",
        "Your account has been deleted. Redirecting..."
      );
      await logout();
    },
    onError: (error: any) => {
      openNotification(
        "error",
        "Deletion Failed",
        getApiErrorMessage(error, "Failed to delete your account.")
      );
    },
  });

  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setConfirmEmail("");
    }
  }, [isOpen]);

  const isEmailConfirmed =
    confirmEmail.toLowerCase() === userEmail.toLowerCase() &&
    userEmail.length > 0;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Request Account Deletion">
      {step === 1 && (
        <>
          <div className="account-deletion__hero">
            <Icon
              name="bx-error-circle"
              size="4rem"
              className="account-deletion__icon text-danger"
            />
            <h3 className="account-deletion__title">
              This action is permanent and cannot be undone
            </h3>
          </div>

          {/* Preflight loading/error/blockers */}
          {isPreflightLoading ? (
            <div className="settings-card__body">
              <Loading
                description="Running pre-deletion checks..."
                size="regular"
              />
            </div>
          ) : preflightError ? (
            <div className="status-banner status-banner--danger">
              <Icon name="bx-error" className="icon" size="1.25rem" />
              <div className="status-banner__content">
                <strong>Could not verify account state.</strong>
                <p>Please try again or contact support.</p>
              </div>
            </div>
          ) : hasBlockers ? (
            <div className="status-banner status-banner--danger">
              <Icon name="bx-error" className="icon" size="1.25rem" />
              <div className="status-banner__content">
                <strong>Account deletion is currently blocked:</strong>
                <ul className="account-deletion__list">
                  {blockers.map((b) => (
                    <li key={b?.type ?? "unknown"}>
                      <Icon
                        name={BLOCKER_ICONS[b?.type] || "bx-error"}
                        size="1rem"
                      />{" "}
                      {b?.message ?? "Unknown issue"}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          {/* Consequences */}
          <div className="status-banner status-banner--warning">
            <Icon name="bx-info-circle" className="icon" size="1.25rem" />
            <div className="status-banner__content">
              <strong>What will happen:</strong>
              <ul className="account-deletion__list">
                {CONSEQUENCES.map((c) => (
                  <li key={c.icon}>
                    <Icon name={c.icon} size="1rem" /> {c.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Download data */}
          <div className="settings-card__body account-deletion__export">
            <p>We recommend downloading your data before proceeding.</p>
            <Button
              label={isExporting ? "Downloading..." : "Download My Data"}
              className="btn btn-outline btn-sm"
              onClick={() => exportData()}
              loading={isExporting}
              disabled={isExporting || isPreflightLoading}
              icon={<Icon name="bx-download" />}
            />
          </div>

          <div className="btn-group account-deletion__actions">
            <Button
              label="Cancel"
              className="btn-outline"
              onClick={onClose}
              icon={<Icon name="bx-x" />}
              disabled={isExporting}
            />
            <Button
              label="Continue"
              className="btn-danger"
              onClick={() => setStep(2)}
              disabled={
                hasBlockers ||
                isPreflightLoading ||
                !!preflightError ||
                isExporting
              }
              icon={<Icon name="bx-right-arrow-alt" />}
            />
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div className="account-deletion__hero">
            <Icon
              name="bx-error-circle"
              size="4rem"
              className="account-deletion__icon text-danger"
            />
            <h3 className="account-deletion__title">Confirm Deletion</h3>
            <p className="account-deletion__desc">
              This will permanently delete your account data. You will be logged
              out immediately and will no longer be able to sign in.
            </p>
          </div>

          <div className="settings-card__body">
            <div className="account-deletion__field">
              <FormLabel htmlFor="confirmEmail" label="">
                Type <strong>{userEmail}</strong> to confirm
              </FormLabel>
              <FormInput
                id="confirmEmail"
                name="confirmEmail"
                value={confirmEmail}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setConfirmEmail(e.target.value)
                }
                placeholder={userEmail}
                disabled={isAnonymising}
              />
            </div>
          </div>

          <div className="btn-group account-deletion__actions">
            <Button
              label="Back"
              className="btn-outline"
              onClick={() => {
                setStep(1);
                setConfirmEmail("");
              }}
              disabled={isAnonymising}
              icon={<Icon name="bx-left-arrow-alt" />}
            />
            <Button
              label="Delete My Account"
              className="btn-danger"
              onClick={() => anonymise()}
              disabled={!isEmailConfirmed || isAnonymising}
              loading={isAnonymising}
              loadingText="Deleting..."
              icon={<Icon name="bx-trash" />}
            />
          </div>
        </>
      )}
    </Modal>
  );
}

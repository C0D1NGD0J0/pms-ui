"use client";

import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { authService } from "@services/auth";
import { useErrorHandler } from "@hooks/index";
import React, { useEffect, useState } from "react";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
} from "@components/FormElements";

interface PasskeyItem {
  credentialId: string;
  friendlyName: string;
  deviceType: string;
  backedUp: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

interface PasskeyManagerProps {
  cuid: string;
}

export const PasskeyManager: React.FC<PasskeyManagerProps> = ({ cuid }) => {
  const t = useTranslations("profile");
  const queryClient = useQueryClient();
  const { openNotification } = useNotification();
  const [supportsWebAuthn, setSupportsWebAuthn] = useState(false);

  useEffect(() => {
    setSupportsWebAuthn(
      typeof window !== "undefined" &&
        typeof window.PublicKeyCredential !== "undefined"
    );
  }, []);
  const { handleMutationError } = useErrorHandler();

  const [friendlyName, setFriendlyName] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState("");

  const { data: passkeysData, isLoading } = useQuery({
    queryKey: ["passkeys", cuid],
    queryFn: () => authService.listPasskeys(cuid),
    enabled: !!cuid && supportsWebAuthn,
  });

  const deleteMutation = useMutation({
    mutationFn: (data: { credentialId: string; password: string }) =>
      authService.deletePasskey(cuid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["passkeys", cuid] });
      queryClient.invalidateQueries({ queryKey: [`/users/${cuid}/profile`] });
      openNotification(
        "success",
        t("security.passkeys"),
        t("security.passkeyRemoved")
      );
      setDeleteTarget(null);
      setDeletePassword("");
    },
    onError: (error) => {
      handleMutationError(error, t("security.passkeyRemoveFailed"));
    },
  });

  const handleRegister = async () => {
    if (!friendlyName.trim()) {
      openNotification(
        "error",
        t("security.passkeys"),
        t("security.passkeyNameRequired")
      );
      return;
    }

    setIsRegistering(true);
    try {
      const { startRegistration } = await import("@simplewebauthn/browser");

      const options = await authService.getPasskeyRegOptions(cuid);
      const authResult = await startRegistration({
        optionsJSON: options,
      } as unknown as Parameters<typeof startRegistration>[0]);

      await authService.verifyPasskeyReg(cuid, {
        friendlyName: friendlyName.trim(),
        registrationResponse: authResult as unknown as Record<string, unknown>,
      });

      queryClient.invalidateQueries({ queryKey: ["passkeys", cuid] });
      queryClient.invalidateQueries({ queryKey: [`/users/${cuid}/profile`] });
      openNotification(
        "success",
        t("security.passkeys"),
        t("security.passkeyRegistered")
      );
      setFriendlyName("");
    } catch (error) {
      const err = error as Error;
      if (err.name === "NotAllowedError") {
        openNotification(
          "info",
          t("security.passkeys"),
          t("security.passkeyCancelled")
        );
      } else {
        handleMutationError(error, t("security.passkeyRegisterFailed"));
      }
    } finally {
      setIsRegistering(false);
    }
  };

  const handleDelete = () => {
    if (!deleteTarget || !deletePassword) return;
    deleteMutation.mutate({
      credentialId: deleteTarget,
      password: deletePassword,
    });
  };

  if (!supportsWebAuthn) {
    return (
      <p className="form-hint">
        <Icon name="bx-info-circle" /> {t("security.browserNoPasskey")}
      </p>
    );
  }

  const passkeys: PasskeyItem[] = Array.isArray(passkeysData)
    ? passkeysData
    : (passkeysData as unknown as { data?: PasskeyItem[] })?.data || [];

  return (
    <div className="passkey-manager">
      {/* Registered passkeys list */}
      {isLoading ? (
        <p>{t("security.loadingPasskeys")}</p>
      ) : passkeys.length === 0 ? (
        <p className="form-hint">{t("security.noPasskeys")}</p>
      ) : (
        <div className="passkey-manager__list">
          {passkeys.map((pk) => (
            <div key={pk.credentialId} className="passkey-manager__item">
              <div className="passkey-manager__info">
                <Icon name="bx-fingerprint" />
                <span className="passkey-manager__name">
                  {pk.friendlyName || t("security.unnamedPasskey")}
                  {pk.backedUp && (
                    <span
                      className="badge badge--synced"
                      title={t("security.syncedAcrossDevices")}
                    >
                      {t("security.synced")}
                    </span>
                  )}
                </span>
                <span className="passkey-manager__meta">
                  {pk.createdAt
                    ? new Date(pk.createdAt).toLocaleDateString()
                    : t("security.unknownDate")}
                  {pk.lastUsedAt
                    ? ` · ${t("security.lastUsed", { date: new Date(pk.lastUsedAt).toLocaleDateString() })}`
                    : ` · ${t("security.neverUsed")}`}
                </span>
              </div>
              {deleteTarget === pk.credentialId ? (
                <div className="passkey-manager__delete-confirm">
                  <FormInput
                    name="deletePassword"
                    type="password"
                    placeholder={t("security.enterPasswordToConfirm")}
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                  />
                  <div className="passkey-manager__delete-actions">
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={handleDelete}
                      disabled={
                        !deletePassword ||
                        deletePassword.length < 6 ||
                        deleteMutation.isPending
                      }
                    >
                      {t("security.confirm")}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setDeleteTarget(null);
                        setDeletePassword("");
                      }}
                      disabled={deleteMutation.isPending}
                    >
                      {t("security.cancel")}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setDeleteTarget(pk.credentialId)}
                  title={t("security.removePasskey")}
                >
                  <Icon name="bx-trash" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add new passkey */}
      <div className="passkey-manager__add">
        <FormField>
          <FormLabel htmlFor="passkeyName" label={t("security.passkeyName")} />
          <FormInput
            name="passkeyName"
            id="passkeyName"
            type="text"
            placeholder={t("security.passkeyNamePlaceholder")}
            value={friendlyName}
            onChange={(e) => setFriendlyName(e.target.value)}
            maxLength={100}
          />
        </FormField>
        <Button
          type="button"
          label={
            isRegistering ? t("security.registering") : t("security.addPasskey")
          }
          className="btn btn-primary"
          icon={<Icon name="bx-plus" />}
          onClick={handleRegister}
          disabled={isRegistering || !friendlyName.trim()}
          loading={isRegistering}
        />
      </div>
    </div>
  );
};

"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useEvent } from "@hooks/event";
import { useTranslations } from "next-intl";
import { useAuth } from "@store/auth.store";
import { authService } from "@services/auth";
import { EventTypes } from "@services/events";
import { useMutation } from "@tanstack/react-query";
import { Button, Modal } from "@components/FormElements";
import { useNotification } from "@hooks/useNotification";
import { signOutAndRedirectToLogin } from "@configs/axios";

// Shown instead of a hard redirect to /login when the session can't be refreshed,
// so whatever the user was typing stays on the page while they sign in again.
export const SessionExpiredModal: React.FC = () => {
  const t = useTranslations("app.sessionExpired");
  const { client } = useAuth();
  const { openNotification } = useNotification();
  const [isOpen, setIsOpen] = useState(false);

  useEvent(EventTypes.SESSION_EXPIRED, () => setIsOpen(true));

  const checkSessionMutation = useMutation({
    mutationFn: () => authService.currentuser(client?.cuid ?? ""),
    onSuccess: () => {
      setIsOpen(false);
      openNotification("success", t("restoredTitle"), t("restoredMessage"));
    },
    onError: () => {
      openNotification("error", t("stillSignedOutTitle"), t("stillSignedOut"));
    },
  });

  // Closing is allowed so the user can copy their work; the next failed request
  // reopens it. Not while the session check is in flight.
  const closeModal = () => {
    if (!checkSessionMutation.isPending) setIsOpen(false);
  };

  const openSignInTab = () => {
    window.open("/login", "_blank", "noopener");
  };

  return (
    <Modal isOpen={isOpen} onClose={closeModal} size="small">
      <Modal.Header title={t("title")} onClose={closeModal} />
      <Modal.Content>
        <p>{t("description")}</p>
        <p className="session-expired__alt">
          {t("discardPrompt")}{" "}
          <Button
            label={t("signInHere")}
            className="btn-text session-expired__link"
            onClick={signOutAndRedirectToLogin}
            disabled={checkSessionMutation.isPending}
          />
        </p>
      </Modal.Content>
      <Modal.Footer>
        <Button
          label={t("openSignIn")}
          className="btn btn-outline"
          onClick={openSignInTab}
          icon={<Icon name="bx-link-external" />}
          disabled={checkSessionMutation.isPending}
        />
        <Button
          label={t("continue")}
          className="btn btn-primary"
          onClick={() => checkSessionMutation.mutate()}
          loading={checkSessionMutation.isPending}
          loadingText={t("checking")}
          disabled={!client?.cuid || checkSessionMutation.isPending}
        />
      </Modal.Footer>
    </Modal>
  );
};

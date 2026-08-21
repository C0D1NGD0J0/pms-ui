"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { useLogout } from "@hooks/useLogout";
import { Button } from "@components/FormElements";

const SUPPORT_EMAIL = "support@propertydesk.com";

interface SuspendedAccountGuardProps {
  children: React.ReactNode;
}

export function SuspendedAccountGuard({
  children,
}: SuspendedAccountGuardProps) {
  const { user } = useAuth();
  const logout = useLogout();

  const isSuspended = user?.client?.suspension?.isActive === true;
  const closedAt = user?.client?.suspension?.at
    ? new Date(user.client.suspension.at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;

  // Find the first non-suspended account to switch to
  const alternateAccount = user?.clients?.find(
    (c) => c.cuid !== user.client?.cuid && c.isConnected
  );

  if (!isSuspended) {
    return <>{children}</>;
  }

  return (
    <div className="suspended-account">
      <div className="suspended-account__card">
        <div className="suspended-account__icon">
          <Icon name="bx-block" />
        </div>
        <h1 className="suspended-account__title">Account Closed</h1>
        <p className="suspended-account__desc">
          {closedAt
            ? `This account was closed on ${closedAt}.`
            : "This account has been closed."}{" "}
          All leases have been terminated, staff disconnected, and vendors
          removed.
        </p>

        {user?.client?.suspension?.reason && (
          <p className="suspended-account__reason">
            Reason: {user.client.suspension.reason}
          </p>
        )}

        <div className="suspended-account__actions">
          {alternateAccount && (
            <Button
              label="Switch Account"
              className="btn-primary"
              icon={<Icon name="bx-transfer" />}
              onClick={() => {
                window.location.href = `/client/${alternateAccount.cuid}/account_settings`;
              }}
            />
          )}
          <Button
            label="Contact Support"
            className="btn-outline"
            icon={<Icon name="bx-support" />}
            onClick={() => {
              window.location.href = `mailto:${SUPPORT_EMAIL}?subject=Account%20Closure%20Inquiry`;
            }}
          />
          <Button
            label="Logout"
            className="btn-outline"
            icon={<Icon name="bx-log-out" />}
            onClick={logout}
          />
        </div>
      </div>
    </div>
  );
}

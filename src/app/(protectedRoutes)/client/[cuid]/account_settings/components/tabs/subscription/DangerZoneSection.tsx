import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

interface DangerZoneSectionProps {
  onCloseAccount?: () => void;
  isAccountClosed?: boolean;
}

export function DangerZoneSection({
  onCloseAccount,
  isAccountClosed,
}: DangerZoneSectionProps) {
  if (!onCloseAccount) return null;

  return (
    <div className="danger-zone">
      <div className="danger-zone__text">
        <h4>
          <Icon name="bx-block" /> Close Account
        </h4>
        <p>
          Permanently close your account. This will terminate all leases,
          disconnect all staff and vendors, and suspend the account.
        </p>
      </div>
      <Button
        className="btn btn-danger btn-sm"
        label="Close Account"
        onClick={onCloseAccount}
        disabled={isAccountClosed}
      />
    </div>
  );
}

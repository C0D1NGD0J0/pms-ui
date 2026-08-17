import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

interface DangerZoneSectionProps {
  isDisabled: boolean;
  onCancel: () => void;
  isCanceling: boolean;
  onCloseAccount?: () => void;
  isAccountClosed?: boolean;
}

export function DangerZoneSection({
  isDisabled,
  onCancel,
  isCanceling,
  onCloseAccount,
  isAccountClosed,
}: DangerZoneSectionProps) {
  return (
    <div className="danger-zone">
      <div className="danger-zone__text">
        <h4>
          <Icon name="bx-error" /> Cancel Subscription
        </h4>
        <p>
          Cancel your plan. You&apos;ll lose access to premium features at the
          end of your billing cycle.
        </p>
      </div>
      <Button
        className="btn btn-danger btn-sm"
        label={isCanceling ? "Canceling..." : "Cancel Plan"}
        onClick={onCancel}
        disabled={isDisabled || isCanceling}
      />

      {onCloseAccount && (
        <>
          <hr
            style={{ margin: "1.5rem 0", borderColor: "var(--border-color)" }}
          />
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
            disabled={isDisabled || isAccountClosed}
          />
        </>
      )}
    </div>
  );
}

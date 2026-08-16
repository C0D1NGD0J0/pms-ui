import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

interface DangerZoneSectionProps {
  isDisabled: boolean;
  onCancel: () => void;
  isCanceling: boolean;
}

export function DangerZoneSection({
  isDisabled,
  onCancel,
  isCanceling,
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
    </div>
  );
}

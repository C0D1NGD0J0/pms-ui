import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

interface PaymentMethodCardProps {
  brand?: string;
  last4?: string;
  onUpdate: () => void;
  onRemove?: () => void;
  isUpdating?: boolean;
}

export function PaymentMethodCard({
  brand,
  last4,
  onUpdate,
  onRemove,
  isUpdating = false,
}: PaymentMethodCardProps) {
  const hasBrand = !!brand && !!last4;

  return (
    <div className="settings-card">
      <div className="settings-card__header">
        <div className="settings-card__icon settings-card__icon--primary">
          <Icon name="bx-credit-card-front" />
        </div>
        <div>
          <h3 className="settings-card__title">Payment Method</h3>
          <p className="settings-card__subtitle">Card on file</p>
        </div>
      </div>
      <div className="settings-card__body">
        {hasBrand ? (
          <div className="pay-card">
            <div className="pay-card__brand">{brand?.toUpperCase()}</div>
            <div className="pay-card__num">**** **** **** {last4}</div>
            <div className="pay-card__meta">
              <div>
                <span className="pay-card__meta-label">Brand</span>
                <span>{brand}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="detail-empty-state">
            <Icon name="bx-credit-card" />
            <p>No payment method on file</p>
          </div>
        )}
      </div>
      <div className="settings-card__footer">
        <Button
          className="btn btn-outline btn-sm"
          label={hasBrand ? "Update" : "Add Card"}
          icon={<Icon name="bx-edit" />}
          onClick={onUpdate}
          loading={isUpdating}
        />
        {hasBrand && onRemove && (
          <Button
            className="btn btn-outline btn-sm"
            label="Remove"
            icon={<Icon name="bx-trash" />}
            onClick={onRemove}
            disabled={isUpdating}
          />
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { formatCurrency } from "@utils/index";
import { Button, Modal } from "@components/FormElements";
import type { InstantPayoutQuote } from "@interfaces/payment.interface";

interface PayoutCardProps {
  quote: InstantPayoutQuote;
  isProcessing: boolean;
  onConfirm: () => void;
}

/**
 * Instant payout of the whole instant-eligible balance. Amount and fee come from Stripe via the
 * balance endpoint; weekly payouts stay free, so the card only appears when instant is possible.
 */
export const PayoutCard: React.FC<PayoutCardProps> = ({
  quote,
  isProcessing,
  onConfirm,
}) => {
  const t = useTranslations("payments.payouts");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const currency = (quote.currency ?? "usd").toUpperCase();

  const handleConfirm = () => {
    onConfirm();
    setIsConfirmOpen(false);
  };

  const breakdownRows = [
    [t("instantAvailable"), formatCurrency(quote.available, currency)],
    [t("instantFee"), `-${formatCurrency(quote.fee, currency)}`],
    [t("instantYouReceive"), formatCurrency(quote.net, currency)],
  ];

  const renderBreakdown = (block: string) => (
    <div className={`${block}__breakdown`}>
      {breakdownRows.map(([label, value]) => (
        <div key={label} className={`${block}__row`}>
          <span>{label}</span>
          <span>{value}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="payout-card-dark">
      <div className="payout-card-dark__header">
        <h3 className="payout-card-dark__title">{t("instantTitle")}</h3>
        <span className="payout-card-dark__badge">{t("instantBadge")}</span>
      </div>

      <div className="payout-card-dark__amount">
        {formatCurrency(quote.net, currency)}
      </div>

      {renderBreakdown("payout-card-dark")}

      <Button
        label={t("instantPayNow")}
        className="btn payout-card-dark__button"
        onClick={() => setIsConfirmOpen(true)}
        disabled={isProcessing}
        loading={isProcessing}
        icon={<Icon name="bx-bolt-circle" />}
      />

      <div className="payout-card-dark__footer">
        <Icon name="bx-info-circle" />
        <span>
          {quote.capped ? t("instantCappedNote") : t("instantFooter")}
        </span>
      </div>

      <Modal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        size="small"
        destroyOnHidden
      >
        <Modal.Header title={t("instantConfirmTitle")} />
        <Modal.Content>
          <div className="instant-payout-confirm">
            <p className="instant-payout-confirm__body">
              {t("instantConfirmBody")}
            </p>
            {renderBreakdown("instant-payout-confirm")}
          </div>
        </Modal.Content>
        <Modal.Footer>
          <Button
            label={t("instantCancel")}
            className="btn btn-default"
            onClick={() => setIsConfirmOpen(false)}
            disabled={isProcessing}
          />
          <Button
            label={t("instantConfirm", {
              amount: formatCurrency(quote.net, currency),
            })}
            className="btn btn-primary"
            onClick={handleConfirm}
            disabled={isProcessing}
          />
        </Modal.Footer>
      </Modal>
    </div>
  );
};

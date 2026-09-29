import Link from "next/link";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

export interface PaymentRefreshViewProps {
  handleReturnToSettings: () => void;
}

export function PaymentRefreshView({
  handleReturnToSettings,
}: PaymentRefreshViewProps) {
  return (
    <div className="page payment-status-page">
      <div className="payment-status payment-status--warning">
        <div className="payment-status__icon">
          <Icon name="bx-error" />
        </div>

        <h1 className="payment-status__title">Verification Incomplete</h1>

        <p className="payment-status__description">
          It looks like you didn&apos;t complete the verification process.
          You&apos;ll need to finish the verification steps before you can start
          accepting online payments.
        </p>

        <div className="payment-status__panel payment-status__panel--warning">
          <div className="payment-status__callout">
            <Icon name="bx-info-circle" />
            <div>
              <strong>Why is verification required?</strong>
              <p>
                Verification is required to comply with financial regulations
                and prevent fraud. This protects both you and your tenants by
                ensuring secure and legitimate transactions.
              </p>
            </div>
          </div>
        </div>

        <div className="payment-status__actions">
          <Button
            label="Return to Account Settings"
            className="btn-primary"
            onClick={handleReturnToSettings}
            icon={<Icon name="bx-cog" />}
          />

          <Link href="/dashboard">
            <Button
              label="Go to Dashboard"
              className="btn-outline"
              icon={<Icon name="bx-home" />}
            />
          </Link>
        </div>

        <div className="payment-status__panel">
          <h4 className="payment-status__panel-title">
            <Icon name="bx-help-circle" />
            Need Help?
          </h4>
          <p>If you&apos;re having trouble with the verification process:</p>
          <ul className="payment-status__list">
            <li>Make sure you have all required documents ready</li>
            <li>Check that your business information is accurate</li>
            <li>Contact our support team if you encounter technical issues</li>
            <li>
              Reach out to our support team if you need additional assistance
            </li>
          </ul>
        </div>

        <p className="payment-status__note">
          💡 You can restart the verification process anytime from Account
          Settings
        </p>
      </div>
    </div>
  );
}

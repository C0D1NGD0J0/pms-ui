import Link from "next/link";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

export interface PaymentSuccessViewProps {
  cuid: string;
  isVerified: boolean;
}

export function PaymentSuccessView({
  cuid,
  isVerified,
}: PaymentSuccessViewProps) {
  if (isVerified) {
    return (
      <div className="page payment-status-page">
        <div className="payment-status payment-status--success">
          <div className="payment-status__icon">
            <Icon name="bx-check" />
          </div>

          <h1 className="payment-status__title">Verification Complete!</h1>

          <p className="payment-status__description">
            Your payment account has been verified. You can now accept online
            rent payments from your tenants.
          </p>

          <div className="payment-status__panel">
            <h4 className="payment-status__panel-title">
              <Icon name="bx-info-circle" />
              What&apos;s Next?
            </h4>
            <ul className="payment-status__list">
              <li>Your payment processing is now active</li>
              <li>Configure automatic rent collection in lease settings</li>
              <li>Tenants will receive payment instructions via email</li>
              <li>
                View transactions and manage payouts in your payment dashboard
              </li>
            </ul>
          </div>

          <div className="payment-status__actions">
            <Link href={`/client/${cuid}/account_settings`}>
              <Button
                label="Go to Account Settings"
                className="btn-primary"
                icon={<Icon name="bx-cog" />}
              />
            </Link>

            <Link href="/dashboard">
              <Button
                label="Go to Dashboard"
                className="btn-outline"
                icon={<Icon name="bx-home" />}
              />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page payment-status-page">
      <div className="payment-status payment-status--pending">
        <div className="payment-status__icon">
          <Icon name="bx-time-five" />
        </div>

        <h1 className="payment-status__title">Verification In Progress</h1>

        <p className="payment-status__description">
          Your information has been submitted for verification. This typically
          completes within a few minutes. You&apos;ll be notified automatically
          once your account is ready.
        </p>

        <div className="payment-status__panel payment-status__panel--muted">
          You can safely close this page. We&apos;ll send a notification and
          update your account settings as soon as verification is confirmed.
        </div>

        <div className="payment-status__actions">
          <Link href={`/client/${cuid}/account_settings`}>
            <Button
              label="Back to Account Settings"
              className="btn-primary"
              icon={<Icon name="bx-cog" />}
            />
          </Link>

          <Link href="/dashboard">
            <Button
              label="Go to Dashboard"
              className="btn-outline"
              icon={<Icon name="bx-home" />}
            />
          </Link>
        </div>
      </div>
    </div>
  );
}

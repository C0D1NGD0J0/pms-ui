import Link from "next/link";
import { UseFormReturnType } from "@mantine/form";
import { IAccountActivationForm } from "@interfaces/auth.interface";
import { AuthIconInput, Button, Form } from "@components/FormElements/";

interface ConsentFormProps {
  form: UseFormReturnType<IAccountActivationForm>;
  isPending: boolean;
  today: string;
  onSubmit: (values: IAccountActivationForm) => void;
}

export const ConsentForm: React.FC<ConsentFormProps> = ({
  form,
  isPending,
  today,
  onSubmit,
}) => {
  return (
    <div className="consent-form">
      {/* Consent notice */}
      <div className="consent-form__notice">
        <h3 className="consent-form__notice-title">
          <i className="bx bx-info-circle" /> Terms of Use &amp; Data Privacy
        </h3>
        <p className="consent-form__notice-body">
          By activating your account you acknowledge that you have read and
          agree to our{" "}
          <Link href="/" className="consent-form__link">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/" className="consent-form__link">
            Privacy Policy
          </Link>
          . Specifically you consent to the following:
        </p>
        <ul className="consent-form__list">
          <li>
            <strong>Data Collection &amp; Processing</strong> — We collect and
            process personal data (name, email address, usage data) to operate
            and improve the platform in accordance with applicable data
            protection laws.
          </li>
          <li>
            <strong>Communication</strong> — We may send you service-related
            emails such as account notifications, invoices, and important
            updates. You can manage marketing preferences in your profile
            settings.
          </li>
          <li>
            <strong>Data Retention</strong> — Your data is retained for as long
            as your account is active or as required by law. You may request
            deletion of your account and associated data at any time by
            contacting support.
          </li>
          <li>
            <strong>Third-Party Services</strong> — We use trusted third-party
            providers (e.g. payment processors, cloud storage) to deliver our
            services. These providers are bound by strict data processing
            agreements.
          </li>
        </ul>
        <p className="consent-form__notice-body">
          To confirm your consent, please enter your full name and
          today&apos;s date below, then click{" "}
          <strong>&ldquo;I Consent &amp; Activate Account&rdquo;</strong>.
        </p>
      </div>

      {/* Consent form fields */}
      <Form
        onSubmit={form.onSubmit(onSubmit)}
        id="consent-form"
        disabled={isPending}
        autoComplete="off"
      >
        <AuthIconInput
          label="First Name"
          type="text"
          icon="bx-user"
          placeholder="Enter your first name"
          name="firstName"
          value={form.values.firstName || ""}
          onChange={(e) => form.setFieldValue("firstName", e.target.value)}
          error={form.errors.firstName ? String(form.errors.firstName) : ""}
        />

        <AuthIconInput
          label="Last Name"
          type="text"
          icon="bx-user"
          placeholder="Enter your last name"
          name="lastName"
          value={form.values.lastName || ""}
          onChange={(e) => form.setFieldValue("lastName", e.target.value)}
          error={form.errors.lastName ? String(form.errors.lastName) : ""}
        />

        <AuthIconInput
          label={`Today's Date — ${today}`}
          type="text"
          icon="bx-calendar"
          placeholder={`Type today's date, e.g. ${today}`}
          name="consentDate"
          value={form.values.consentDate || ""}
          onChange={(e) => form.setFieldValue("consentDate", e.target.value)}
          error={
            form.errors.consentDate ? String(form.errors.consentDate) : ""
          }
        />

        <div className="btn-group">
          <Button
            label={isPending ? "Activating..." : "I Consent & Activate Account"}
            className="btn btn-primary btn-full"
            type="submit"
            disabled={!form.isValid() || isPending}
            loading={isPending}
          />
        </div>
      </Form>
    </div>
  );
};

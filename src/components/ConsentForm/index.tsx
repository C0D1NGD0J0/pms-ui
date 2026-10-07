import Link from "next/link";
import { Icon } from "@components/Icon";
import { UseFormReturnType } from "@mantine/form";
import { IAccountActivationForm } from "@interfaces/auth.interface";
import { AuthIconInput, Button, Form } from "@components/FormElements/";

interface ConsentFormProps {
  form: UseFormReturnType<IAccountActivationForm>;
  isPending: boolean;
  onSubmit: (values: IAccountActivationForm) => void;
}

export const ConsentForm: React.FC<ConsentFormProps> = ({
  form,
  isPending,
  onSubmit,
}) => {
  return (
    <div className="consent-form">
      <div className="consent-form__notice">
        <p className="consent-form__notice-body">
          By activating your account you agree to our{" "}
          <Link
            href="/terms"
            className="consent-form__link"
            target="_blank"
            rel="noopener noreferrer"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="consent-form__link"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy Policy
          </Link>
          , including:
        </p>
        <ul className="consent-form__list">
          <li>
            <Icon name="bx-check" /> Collection and processing of personal data
            to operate the platform
          </li>
          <li>
            <Icon name="bx-check" /> Service-related emails (notifications,
            invoices, updates)
          </li>
          <li>
            <Icon name="bx-check" /> Use of trusted third-party providers for
            payments and storage
          </li>
          <li>
            <Icon name="bx-check" /> Data retained while your account is active;
            deletion available on request
          </li>
        </ul>
      </div>

      <p className="consent-form__instruction">
        Enter your name and today&apos;s date to confirm.
      </p>

      <Form
        onSubmit={form.onSubmit(onSubmit)}
        id="consent-form"
        disabled={isPending}
        autoComplete="off"
      >
        <div className="consent-form__row">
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
        </div>

        <AuthIconInput
          label="Today's Date"
          type="text"
          icon="bx-calendar"
          placeholder="YYYY-MM-DD"
          name="consentDate"
          value={form.values.consentDate || ""}
          onChange={(e) => form.setFieldValue("consentDate", e.target.value)}
          error={form.errors.consentDate ? String(form.errors.consentDate) : ""}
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

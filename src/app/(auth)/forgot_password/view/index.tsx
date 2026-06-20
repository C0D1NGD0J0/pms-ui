import Link from "next/link";
import { Icon } from "@components/Icon";
import { authCopy } from "@utils/authCopy";
import { UseFormReturnType } from "@mantine/form";
import { AuthIconInput, Form } from "@components/FormElements/";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";

import { ForgotPasswordForm } from "../hook/useForgotPasswordLogic";

interface ForgotPasswordViewProps {
  form: UseFormReturnType<ForgotPasswordForm>;
  isPending: boolean;
  handleSubmit: (values: ForgotPasswordForm) => void;
}

const { forgotPassword } = authCopy;

export function ForgotPasswordView({
  form,
  isPending,
  handleSubmit,
}: ForgotPasswordViewProps) {
  return (
    <>
      <ModernAuthLayout
        brandContent={
          <AuthBrandPanel>
            <Icon name="bx-lock-open" className="auth-brand-panel__icon" />
            <h1 className="auth-brand-panel__title">{forgotPassword.title}</h1>
            <p className="auth-brand-panel__subtitle">
              Don&apos;t worry, it happens to everyone
            </p>
            <p
              style={{
                fontSize: "1.5rem",
                lineHeight: "1.6",
                opacity: "0.9",
                marginTop: "2rem",
              }}
            >
              {forgotPassword.subtitle}
            </p>
          </AuthBrandPanel>
        }
      >
        <AuthFormPanel
          title={forgotPassword.title}
          footer={
            <>
              Remember your password? <Link href="/login">Sign in</Link>
            </>
          }
        >
          <Form
            onSubmit={form.onSubmit(handleSubmit)}
            id="forgotPwd-form"
            disabled={isPending}
            autoComplete="off"
          >
            <AuthIconInput
              label={forgotPassword.emailLabel}
              type="email"
              icon="bx-envelope"
              placeholder={forgotPassword.emailPlaceholder}
              name="email"
              value={form.values.email || ""}
              onChange={(e) => form.setFieldValue("email", e.target.value)}
              error={
                form.isTouched("email")
                  ? (form.errors["email"] as string)
                  : undefined
              }
              autoComplete="email"
            />

            <button
              type="submit"
              disabled={!form.isValid() || isPending}
              className="auth-button"
            >
              {isPending ? forgotPassword.sendingBtn : forgotPassword.submitBtn}
            </button>
          </Form>
        </AuthFormPanel>
      </ModernAuthLayout>
    </>
  );
}

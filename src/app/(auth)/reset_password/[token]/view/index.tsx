import Link from "next/link";
import { Icon } from "@components/Icon";
import { authCopy } from "@utils/authCopy";
import { Loading } from "@components/Loading";
import { UseFormReturnType } from "@mantine/form";
import { IResetPasswordForm } from "@interfaces/auth.interface";
import {
  PasswordRequirements,
  AuthIconInput,
  Form,
} from "@components/FormElements/";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";

interface ResetPasswordViewProps {
  form: UseFormReturnType<IResetPasswordForm>;
  isPending: boolean;
  handleSubmit: (values: IResetPasswordForm) => void;
  token: string;
}

const { resetPassword } = authCopy;

export function ResetPasswordView({
  form,
  isPending,
  handleSubmit,
  token,
}: ResetPasswordViewProps) {
  if (!token) {
    return <Loading description="Broken url..." />;
  }

  return (
    <>
      <ModernAuthLayout
        brandContent={
          <AuthBrandPanel>
            <Icon name="bx-shield-alt-2" className="auth-brand-panel__icon" />
            <h1 className="auth-brand-panel__title">{resetPassword.title}</h1>
            <p className="auth-brand-panel__subtitle">
              Secure your account with a strong password
            </p>
            <ul className="auth-brand-panel__features">
              <li className="auth-brand-panel__feature">
                <Icon name="bx-check-circle" />
                <span>At least 8 characters long</span>
              </li>
              <li className="auth-brand-panel__feature">
                <Icon name="bx-check-circle" />
                <span>Include uppercase and lowercase letters</span>
              </li>
              <li className="auth-brand-panel__feature">
                <Icon name="bx-check-circle" />
                <span>Add numbers for extra security</span>
              </li>
            </ul>
          </AuthBrandPanel>
        }
      >
        <AuthFormPanel
          title={resetPassword.subtitle}
          footer={
            <>
              Remember your password? <Link href="/login">{resetPassword.signIn}</Link>
            </>
          }
        >
          <Form
            onSubmit={form.onSubmit(handleSubmit)}
            id="resetPwd-form"
            disabled={isPending}
            autoComplete="off"
          >
            {form.errors["token"] && (
              <p
                style={{
                  color: "var(--danger-color)",
                  marginBottom: "1.5rem",
                  fontSize: "1.4rem",
                }}
              >
                {form.errors["token"]}
              </p>
            )}

            <AuthIconInput
              label={resetPassword.passwordLabel}
              type="password"
              icon="bx-lock-alt"
              placeholder={resetPassword.passwordPlaceholder}
              name="password"
              value={form.values.password || ""}
              onChange={(e) => form.setFieldValue("password", e.target.value)}
              error={
                form.isTouched("password")
                  ? (form.errors["password"] as string)
                  : undefined
              }
              autoComplete="new-password"
            />

            <AuthIconInput
              label={resetPassword.confirmLabel}
              type="password"
              icon="bx-lock-alt"
              placeholder={resetPassword.confirmPlaceholder}
              name="cpassword"
              value={form.values.cpassword || ""}
              onChange={(e) => form.setFieldValue("cpassword", e.target.value)}
              error={
                form.isTouched("cpassword")
                  ? (form.errors["cpassword"] as string)
                  : undefined
              }
              autoComplete="new-password"
            />

            <PasswordRequirements
              password={form.values.password}
              confirmPassword={form.values.cpassword}
            />

            <button
              type="submit"
              disabled={!form.isValid() || isPending}
              className="auth-button"
              style={{ marginTop: "1rem" }}
            >
              {isPending ? resetPassword.resettingBtn : resetPassword.submitBtn}
            </button>
          </Form>
        </AuthFormPanel>
      </ModernAuthLayout>
    </>
  );
}

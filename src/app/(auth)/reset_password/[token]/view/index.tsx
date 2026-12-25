import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { UseFormReturnType } from "@mantine/form";
import { IResetPasswordForm } from "@interfaces/auth.interface";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";
import {
  PasswordRequirements,
  AuthIconInput,
  Button,
  Form,
} from "@components/FormElements/";

interface ResetPasswordViewProps {
  form: UseFormReturnType<IResetPasswordForm>;
  isPending: boolean;
  handleSubmit: (values: IResetPasswordForm) => void;
  token: string;
}

export function ResetPasswordView({
  form,
  isPending,
  handleSubmit,
  token,
}: ResetPasswordViewProps) {
  const t = useTranslations("auth.resetPassword");

  if (!token) {
    return <Loading description="Broken url..." />;
  }

  return (
    <>
      <ModernAuthLayout
        brandContent={
          <AuthBrandPanel>
            <Icon name="bx-shield-alt-2" className="auth-brand-panel__icon" />
            <h1 className="auth-brand-panel__title">{t("title")}</h1>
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
            <object
              type="image/svg+xml"
              data="/assets/auth/reset-password.svg"
              className="auth-brand-panel__illustration"
            >
              Reset password illustration
            </object>
          </AuthBrandPanel>
        }
      >
        <AuthFormPanel
          title={t("subtitle")}
          footer={
            <>
              Remember your password? <Link href="/login">{t("signIn")}</Link>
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
              <p className="auth-form-panel__error-message">
                {form.errors["token"]}
              </p>
            )}

            <AuthIconInput
              label={t("passwordLabel")}
              type="password"
              icon="bx-lock-alt"
              placeholder={t("passwordPlaceholder")}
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
              label={t("confirmLabel")}
              type="password"
              icon="bx-lock-alt"
              placeholder={t("confirmPlaceholder")}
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

            <Button
              variant="plain"
              type="submit"
              disabled={!form.isValid() || isPending}
              className="auth-button"
              style={{ marginTop: "1rem" }}
            >
              {isPending ? t("resettingBtn") : t("submitBtn")}
            </Button>
          </Form>
        </AuthFormPanel>
      </ModernAuthLayout>
    </>
  );
}

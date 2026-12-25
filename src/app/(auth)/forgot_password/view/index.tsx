import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { AuthIconInput, Button, Form } from "@components/FormElements/";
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
  // Cloudflare Turnstile; absent when no site key is configured
  captchaWidget?: ReactNode;
  isCaptchaReady?: boolean;
}

export function ForgotPasswordView({
  form,
  isPending,
  handleSubmit,
  captchaWidget,
  isCaptchaReady = true,
}: ForgotPasswordViewProps) {
  const t = useTranslations("auth.forgotPassword");

  return (
    <>
      <ModernAuthLayout
        brandContent={
          <AuthBrandPanel>
            <Icon name="bx-lock-open" className="auth-brand-panel__icon" />
            <h1 className="auth-brand-panel__title">{t("title")}</h1>
            <p className="auth-brand-panel__subtitle">
              Don&apos;t worry, it happens to everyone
            </p>
            <p className="auth-brand-panel__description">{t("subtitle")}</p>
            <object
              type="image/svg+xml"
              data="/assets/auth/forgot-password.svg"
              className="auth-brand-panel__illustration"
            >
              Forgot password illustration
            </object>
          </AuthBrandPanel>
        }
      >
        <AuthFormPanel
          title={t("title")}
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
              label={t("emailLabel")}
              type="email"
              icon="bx-envelope"
              placeholder={t("emailPlaceholder")}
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

            {captchaWidget}

            <Button
              variant="plain"
              type="submit"
              disabled={!form.isValid() || isPending || !isCaptchaReady}
              className="auth-button"
            >
              {isPending ? t("sendingBtn") : t("submitBtn")}
            </Button>
          </Form>
        </AuthFormPanel>
      </ModernAuthLayout>
    </>
  );
}

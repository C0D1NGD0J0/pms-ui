import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { ILoginForm } from "@interfaces/auth.interface";
import { SelectClientAccountModal } from "@components/SelectClientAccountModal";
import {
  ModernAuthLayout,
  AuthBrandPanel,
  AuthFormPanel,
} from "@components/AuthLayout";
import {
  SocialLoginButtons,
  AuthIconInput,
  Checkbox,
  Button,
  Form,
} from "@components/FormElements/";

interface LoginViewProps {
  form: UseFormReturnType<ILoginForm>;
  loginStep: "email" | "credentials";
  loginType: "password" | "otp";
  maskedPhone: string;
  isSubmitting: boolean;
  isModalOpen: boolean;
  userAccounts: Array<{ cuid: string; clientDisplayName: string }>;
  selectedClient: string;
  handleSubmit: (values: ILoginForm) => void;
  handleSelect: (cuid: string) => void;
  handleModalConfirm: () => void;
  toggleModal: (isOpen: boolean) => void;
  handleBack: () => void;
  handleResendOTP: () => void;
}

const BRAND_FEATURE_KEYS = [
  { icon: "bx-money", key: "rent" },
  { icon: "bx-edit", key: "leases" },
  { icon: "bx-wrench", key: "maintenance" },
  { icon: "bx-bar-chart-alt-2", key: "analytics" },
] as const;

export function LoginView({
  form,
  loginStep,
  loginType,
  maskedPhone,
  isModalOpen,
  userAccounts,
  selectedClient,
  handleSelect,
  handleModalConfirm,
  toggleModal,
  handleSubmit,
  handleBack,
  handleResendOTP,
  isSubmitting,
}: LoginViewProps) {
  const t = useTranslations("auth");

  return (
    <>
      <ModernAuthLayout
        brandContent={
          <AuthBrandPanel>
            <img
              src="/assets/imgs/logo-icon.svg"
              alt="PropertyDesk"
              className="auth-brand-panel__logo"
              style={{ width: "6.4rem", height: "6.4rem" }}
            />
            <h1 className="auth-brand-panel__title">{t("brand.name")}</h1>
            <p className="auth-brand-panel__subtitle">{t("brand.tagline")}</p>
            <p
              style={{
                fontSize: "1.5rem",
                lineHeight: "1.6",
                opacity: "0.9",
                marginBottom: "3rem",
              }}
            >
              {t("brand.description")}
            </p>
            <ul className="auth-brand-panel__features">
              {BRAND_FEATURE_KEYS.map(({ icon, key }) => (
                <li key={icon} className="auth-brand-panel__feature">
                  <Icon name={icon} />
                  <span>{t(`brand.features.${key}`)}</span>
                </li>
              ))}
            </ul>
          </AuthBrandPanel>
        }
      >
        <AuthFormPanel
          title={t("login.title")}
          footer={
            <>
              {t("login.noAccount")}{" "}
              <Link href="/register">{t("login.signUp")}</Link>
            </>
          }
        >
          <Form
            onSubmit={(e) => {
              e.preventDefault();
              if (loginStep === "email") {
                handleSubmit(form.values);
              } else {
                form.onSubmit(handleSubmit)(e);
              }
            }}
            id="login-form"
            disabled={isSubmitting}
            autoComplete="off"
          >
            <AuthIconInput
              label={t("login.emailLabel")}
              type="email"
              icon="bx-envelope"
              placeholder={t("login.emailPlaceholder")}
              name="email"
              value={form.values.email || ""}
              onChange={(e) => form.setFieldValue("email", e.target.value)}
              error={
                form.isTouched("email")
                  ? (form.errors["email"] as string)
                  : undefined
              }
              autoComplete="email"
              disabled={loginStep === "credentials"}
            />

            {loginStep === "credentials" && loginType === "password" && (
              <>
                <AuthIconInput
                  label={t("login.passwordLabel")}
                  type="password"
                  icon="bx-lock-alt"
                  placeholder={t("login.passwordPlaceholder")}
                  name="password"
                  value={form.values.password || ""}
                  onChange={(e) =>
                    form.setFieldValue("password", e.target.value)
                  }
                  error={
                    form.isTouched("password")
                      ? (form.errors["password"] as string)
                      : undefined
                  }
                  autoComplete="current-password"
                />

                <div className="flex-row flex-between">
                  <Checkbox
                    id="rememberMe"
                    name="rememberMe"
                    label={t("login.rememberMe")}
                    checked={form.values.rememberMe ?? false}
                    onChange={(e) =>
                      form.setFieldValue("rememberMe", e.target.checked)
                    }
                  />
                  <Link href="/forgot_password" className="btn-text">
                    {t("login.forgotPassword")}
                  </Link>
                </div>
              </>
            )}

            {loginStep === "credentials" && loginType === "otp" && (
              <>
                <p
                  style={{
                    fontSize: "1.3rem",
                    color: "var(--text-secondary)",
                    marginBottom: "1rem",
                  }}
                >
                  {t("login.otpPrompt", { phone: maskedPhone })}
                </p>
                <AuthIconInput
                  label={t("login.otpLabel")}
                  type="text"
                  icon="bx-key"
                  placeholder={t("login.otpPlaceholder")}
                  name="otp"
                  value={form.values.otp || ""}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                    form.setFieldValue("otp", val);
                  }}
                  error={
                    form.isTouched("otp")
                      ? (form.errors["otp"] as string)
                      : undefined
                  }
                  autoComplete="one-time-code"
                />
                <div className="flex-row flex-between">
                  <Checkbox
                    id="rememberMe"
                    name="rememberMe"
                    label={t("login.rememberMe")}
                    checked={form.values.rememberMe ?? false}
                    onChange={(e) =>
                      form.setFieldValue("rememberMe", e.target.checked)
                    }
                  />
                  <button
                    type="button"
                    className="btn-text"
                    onClick={handleResendOTP}
                    disabled={isSubmitting}
                  >
                    {t("login.resendCode")}
                  </button>
                </div>
              </>
            )}

            <div className="btn-group">
              {loginStep === "credentials" && (
                <Button
                  type="button"
                  onClick={handleBack}
                  label={t("login.backBtn")}
                  className="btn-outline"
                  disabled={isSubmitting}
                />
              )}
              <Button
                type="submit"
                disabled={
                  loginStep === "email"
                    ? !form.values.email || !!form.errors["email"]
                    : !form.isValid()
                }
                loading={isSubmitting}
                label={
                  loginStep === "email"
                    ? t("login.continueBtn")
                    : loginType === "otp"
                      ? t("login.verifyBtn")
                      : t("login.signInBtn")
                }
                loadingText={
                  loginStep === "email"
                    ? t("login.checkingBtn")
                    : t("login.signingInBtn")
                }
                className="btn-primary btn-full"
              />
            </div>
          </Form>

          {loginStep === "email" && <SocialLoginButtons />}
        </AuthFormPanel>
      </ModernAuthLayout>

      {isModalOpen && userAccounts.length > 0 && (
        <SelectClientAccountModal
          isOpen={isModalOpen}
          userAccounts={userAccounts}
          selectedClient={selectedClient}
          onSelect={handleSelect}
          onCancel={() => toggleModal(false)}
          onConfirm={handleModalConfirm}
        />
      )}
    </>
  );
}

import Link from "next/link";
import { Icon } from "@components/Icon";
import { authCopy } from "@utils/authCopy";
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

const { brand, login } = authCopy;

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
  return (
    <>
      <ModernAuthLayout
        brandContent={
          <AuthBrandPanel>
            <Icon name="bx-buildings" className="auth-brand-panel__icon" />
            <h1 className="auth-brand-panel__title">{brand.name}</h1>
            <p className="auth-brand-panel__subtitle">{brand.tagline}</p>
            <p
              style={{
                fontSize: "1.5rem",
                lineHeight: "1.6",
                opacity: "0.9",
                marginBottom: "3rem",
              }}
            >
              {brand.description}
            </p>
            <ul className="auth-brand-panel__features">
              {brand.features.map((feature) => (
                <li key={feature.icon} className="auth-brand-panel__feature">
                  <Icon name={feature.icon} />
                  <span>{feature.text}</span>
                </li>
              ))}
            </ul>
          </AuthBrandPanel>
        }
      >
        <AuthFormPanel
          title={login.title}
          footer={
            <>
              {login.noAccount}{" "}
              <Link href="/register">{login.signUp}</Link>
            </>
          }
        >
          <Form
            onSubmit={form.onSubmit(handleSubmit)}
            id="login-form"
            disabled={isSubmitting}
            autoComplete="off"
          >
            <AuthIconInput
              label={login.emailLabel}
              type="email"
              icon="bx-envelope"
              placeholder={login.emailPlaceholder}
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
                  label={login.passwordLabel}
                  type="password"
                  icon="bx-lock-alt"
                  placeholder={login.passwordPlaceholder}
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
                    label={login.rememberMe}
                    checked={form.values.rememberMe ?? false}
                    onChange={(e) =>
                      form.setFieldValue("rememberMe", e.target.checked)
                    }
                  />
                  <Link href="/forgot_password" className="btn-text">
                    {login.forgotPassword}
                  </Link>
                </div>
              </>
            )}

            {loginStep === "credentials" && loginType === "otp" && (
              <>
                <p style={{ fontSize: "1.3rem", color: "var(--text-secondary)", marginBottom: "1rem" }}>
                  {login.otpPrompt(maskedPhone)}
                </p>
                <AuthIconInput
                  label={login.otpLabel}
                  type="text"
                  icon="bx-key"
                  placeholder={login.otpPlaceholder}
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
                    label={login.rememberMe}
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
                    {login.resendCode}
                  </button>
                </div>
              </>
            )}

            <div className="btn-group">
              {loginStep === "credentials" && (
                <Button
                  type="button"
                  onClick={handleBack}
                  label={login.backBtn}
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
                    ? login.continueBtn
                    : loginType === "otp"
                      ? login.verifyBtn
                      : login.signInBtn
                }
                loadingText={
                  loginStep === "email"
                    ? login.checkingBtn
                    : login.signingInBtn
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

"use client";
import { Icon } from "@components/Icon";
import { UseFormReturnType } from "@mantine/form";
import { ISignupForm } from "@interfaces/auth.interface";
import {
  PasswordStrengthIndicator,
  AuthIconInput,
  Button,
  Modal,
} from "@components/FormElements";

interface SetPasswordModalProps {
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement> | string,
    field?: keyof ISignupForm
  ) => void;
  onSubmit: (values: ISignupForm) => void;
  formContext: UseFormReturnType<
    ISignupForm,
    (values: ISignupForm) => ISignupForm
  >;
  // Cloudflare Turnstile; absent when no site key is configured
  captchaWidget?: React.ReactNode;
  isCaptchaReady?: boolean;
}

export default function SetPasswordModal({
  isOpen,
  isPending,
  onClose,
  onChange,
  onSubmit,
  formContext,
  captchaWidget,
  isCaptchaReady = true,
}: SetPasswordModalProps) {
  const password = formContext.values.password;
  const cpassword = formContext.values.cpassword;
  const isPasswordValid =
    password.length >= 8 &&
    password.length <= 15 &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    cpassword.length > 0 &&
    password === cpassword;

  const handleClose = () => {
    if (!isPending) onClose();
  };

  const handleSubmit = () => {
    const result = formContext.validate();
    if (!result.hasErrors) {
      onSubmit(formContext.values);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="small">
      <Modal.Header title="Set Your Password" onClose={handleClose} />
      <Modal.Content>
        <p className="set-password-modal__hint">
          Almost there! Create a secure password to protect your account.
        </p>
        <AuthIconInput
          label="Password"
          type="password"
          icon="bx-lock-alt"
          placeholder="Create a password"
          name="password"
          value={formContext.values.password}
          onChange={onChange}
          error={formContext.errors.password as string}
          autoComplete="new-password"
        />
        <PasswordStrengthIndicator password={formContext.values.password} />
        <AuthIconInput
          label="Confirm Password"
          type="password"
          icon="bx-lock-alt"
          placeholder="Confirm your password"
          name="cpassword"
          value={formContext.values.cpassword}
          onChange={onChange}
          error={formContext.errors.cpassword as string}
          autoComplete="new-password"
        />
        {captchaWidget}
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Back"
          onClick={handleClose}
          className="btn-outline btn-full"
          icon={<Icon name="bx-arrow-back" />}
          disabled={isPending}
        />
        <Button
          label="Create Account"
          onClick={handleSubmit}
          disabled={!isPasswordValid || isPending || !isCaptchaReady}
          loading={isPending}
          loadingText="Creating account..."
          className="btn-primary btn-full"
          iconPosition="right"
          icon={<Icon name="bxs-user-account" />}
        />
      </Modal.Footer>
    </Modal>
  );
}

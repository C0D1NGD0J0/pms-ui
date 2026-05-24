"use client";
import { UseFormReturnType } from "@mantine/form";
import { ISignupForm } from "@interfaces/auth.interface";
import {
import { Icon } from "@components/Icon";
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
}

export default function SetPasswordModal({
  isOpen,
  isPending,
  onClose,
  onChange,
  onSubmit,
  formContext,
}: SetPasswordModalProps) {
  const handleSubmit = () => {
    const result = formContext.validate();
    if (!result.hasErrors) {
      onSubmit(formContext.values);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small">
      <Modal.Header title="Set Your Password" onClose={onClose} />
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
      </Modal.Content>
      <Modal.Footer>
        <Button
          label="Back"
          onClick={onClose}
          className="btn-outline btn-full"
          icon={<Icon name="bx-arrow-back" />}
        />
        <Button
          label={isPending ? "Creating account..." : "Create Account"}
          onClick={handleSubmit}
          disabled={isPending}
          className="btn-primary btn-full"
          iconPosition="right"
          icon={<i className="bx bxs-user-account" />}
        />
      </Modal.Footer>
    </Modal>
  );
}

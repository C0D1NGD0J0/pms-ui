"use client";

import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import {
  ModalContent,
  ModalFooter,
  Modal,
} from "@components/FormElements/Modal";

interface PhoneVerificationModalProps {
  isOpen: boolean;
  phone: string;
  isSending: boolean;
  isVerifying: boolean;
  cooldown: number;
  onVerify: (code: string) => Promise<boolean>;
  onResend: () => Promise<boolean | undefined>;
  onClose: () => void;
}

export function PhoneVerificationModal({
  isOpen,
  phone,
  isSending,
  isVerifying,
  cooldown,
  onVerify,
  onResend,
  onClose,
}: PhoneVerificationModalProps) {
  const [code, setCode] = useState("");
  const maskedPhone = phone
    ? `${phone.slice(0, 3)}•••••${phone.slice(-4)}`
    : "";

  const isBusy = isSending || isVerifying;

  const handleVerify = async () => {
    if (code.length !== 6 || isBusy) return;
    const success = await onVerify(code);
    if (success) setCode("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleVerify();
  };

  const handleClose = () => {
    if (isBusy) return;
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Verify Phone Number"
      size="small"
    >
      <ModalContent>
        <div style={{ textAlign: "center", padding: "1rem 0" }}>
          <Icon
            name="bxs-phone"
            size="4rem"
            style={{ marginBottom: "1rem", opacity: 0.6 }}
          />
          <p style={{ marginBottom: "1.6rem", fontSize: "1.3rem" }}>
            We sent a 6-digit verification code to{" "}
            <strong>{maskedPhone}</strong>
          </p>
          <div onKeyDown={handleKeyDown} style={{ textAlign: "center" }}>
            <input
              id="otp-code"
              name="otp-code"
              type="text"
              className="form-input"
              value={code}
              placeholder="Enter 6-digit code"
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                setCode(val);
              }}
              style={{
                textAlign: "center",
                fontSize: "2rem",
                letterSpacing: "0.8rem",
              }}
              autoComplete="one-time-code"
              inputMode="numeric"
            />
          </div>
          <div style={{ marginTop: "1.2rem", fontSize: "1.2rem" }}>
            {cooldown > 0 ? (
              <span className="text-grey">Resend code in {cooldown}s</span>
            ) : (
              <Button
                variant="plain"
                type="button"
                className="btn-text"
                onClick={onResend}
                disabled={isBusy}
                style={{ fontSize: "1.2rem" }}
              >
                {isSending ? "Sending..." : "Resend Code"}
              </Button>
            )}
          </div>
        </div>
      </ModalContent>
      <ModalFooter>
        <Button
          label="Skip for now"
          className="btn-outline"
          onClick={handleClose}
          disabled={isBusy}
        />
        <Button
          label={isVerifying ? "Verifying..." : "Verify"}
          className="btn-primary"
          onClick={handleVerify}
          disabled={code.length !== 6 || isBusy}
          icon={
            isVerifying ? (
              <Icon name="bx-loader-alt" spin />
            ) : (
              <Icon name="bx-check" />
            )
          }
        />
      </ModalFooter>
    </Modal>
  );
}

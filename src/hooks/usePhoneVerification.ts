import { userService } from "@services/users";
import { useQueryClient } from "@tanstack/react-query";
import { useNotification } from "@hooks/useNotification";
import { NOTIFICATION_SETTINGS_KEYS } from "@utils/constants";
import { useCallback, useEffect, useState, useRef } from "react";

interface UsePhoneVerificationOptions {
  cuid: string;
  onVerified?: () => void;
}

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

function toE164(raw: string): string | null {
  let cleaned = raw.trim();
  if (!cleaned.startsWith("+")) cleaned = `+${cleaned}`;
  return E164_REGEX.test(cleaned) ? cleaned : null;
}

export function usePhoneVerification({
  cuid,
  onVerified,
}: UsePhoneVerificationOptions) {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<NodeJS.Timeout | null>(null);
  const { openNotification } = useNotification();

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);
  const startCooldown = useCallback((seconds: number) => {
    setCooldown(seconds);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          if (cooldownRef.current) clearInterval(cooldownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const sendOTP = useCallback(
    async (phoneNumber: string) => {
      if (!cuid || !phoneNumber) return false;
      const e164 = toE164(phoneNumber);
      if (!e164) {
        openNotification(
          "error",
          "Invalid Phone Number",
          "Enter your phone number with country code (e.g. +14155551234)."
        );
        return false;
      }
      setIsSending(true);
      try {
        await userService.sendPhoneVerification(cuid, e164);
        setPhone(e164);
        setIsModalOpen(true);
        startCooldown(60);
        openNotification(
          "success",
          "Code Sent",
          "A verification code has been sent to your phone."
        );
        return true;
      } catch (error: unknown) {
        const err = error as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        openNotification(
          "error",
          "Failed to Send Code",
          err?.response?.data?.message ||
            err?.message ||
            "Could not send verification code."
        );
        return false;
      } finally {
        setIsSending(false);
      }
    },
    [cuid, openNotification, startCooldown]
  );

  const verifyOTP = useCallback(
    async (code: string) => {
      if (!cuid || !phone) return false;
      setIsVerifying(true);
      try {
        const result = await userService.confirmPhoneOTP(cuid, phone, code);
        if (result?.success) {
          openNotification(
            "success",
            "Phone Verified",
            "Your phone number has been verified successfully."
          );
          setIsModalOpen(false);
          // A verified phone unlocks the SMS switch in notification preferences
          queryClient.invalidateQueries({
            queryKey: NOTIFICATION_SETTINGS_KEYS.view(cuid),
          });
          onVerified?.();
          return true;
        }
        openNotification(
          "error",
          "Invalid Code",
          result?.error || "The code you entered is incorrect."
        );
        return false;
      } catch (error: unknown) {
        const err = error as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        openNotification(
          "error",
          "Verification Failed",
          err?.response?.data?.message ||
            err?.message ||
            "Could not verify code."
        );
        return false;
      } finally {
        setIsVerifying(false);
      }
    },
    [cuid, phone, openNotification, onVerified, queryClient]
  );

  const resendOTP = useCallback(async () => {
    if (cooldown > 0 || !phone) return;
    return sendOTP(phone);
  }, [cooldown, phone, sendOTP]);

  const openModal = useCallback((phoneNumber: string) => {
    setPhone(phoneNumber);
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  return {
    isModalOpen,
    isSending,
    isVerifying,
    cooldown,
    phone,
    sendOTP,
    verifyOTP,
    resendOTP,
    openModal,
    closeModal,
  };
}

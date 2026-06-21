"use client";

import { PhoneVerificationModal } from "@components/PhoneVerificationModal";

import { useProfileEditLogic } from "./hook";
import { ProfileEditView as Component } from "./view";

interface Props {
  params: Promise<{ uid: string }>;
}

export default function ProfileEditPage({ params }: Props) {
  const { phoneVerificationModal, ...logic } = useProfileEditLogic(params);

  return (
    <>
      <Component {...logic} />
      <PhoneVerificationModal
        isOpen={phoneVerificationModal.isModalOpen}
        phone={phoneVerificationModal.phone}
        isSending={phoneVerificationModal.isSending}
        isVerifying={phoneVerificationModal.isVerifying}
        cooldown={phoneVerificationModal.cooldown}
        onVerify={phoneVerificationModal.verifyOTP}
        onResend={phoneVerificationModal.resendOTP}
        onClose={phoneVerificationModal.closeModal}
      />
    </>
  );
}

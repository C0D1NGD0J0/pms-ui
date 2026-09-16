"use client";

import React from "react";

import { useLoginLogic } from "./hook";
import { LoginView as Component } from "./view";

export default function LoginClient() {
  const logic = useLoginLogic();

  return (
    <Component
      form={logic.form}
      loginStep={logic.loginStep}
      loginType={logic.loginType}
      maskedPhone={logic.maskedPhone}
      isSubmitting={logic.isSubmitting}
      isModalOpen={logic.isModalOpen}
      userAccounts={logic.userAccounts}
      selectedClient={logic.selectedClient}
      isPasskeyPromptActive={logic.isPasskeyPromptActive}
      handleSubmit={logic.handleSubmit}
      handleSelect={logic.handleSelect}
      handleModalConfirm={logic.handleModalConfirm}
      handlePasskeyFallback={logic.handlePasskeyFallback}
      handleDiscoverablePasskeyLogin={logic.handleDiscoverablePasskeyLogin}
      triggerPasskeyLogin={logic.triggerPasskeyLogin}
      toggleModal={logic.toggleModal}
      handleBack={logic.handleBack}
      handleResendOTP={logic.handleResendOTP}
    />
  );
}

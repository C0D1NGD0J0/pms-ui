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
      isSubmitting={logic.isSubmitting}
      isSwitchingAccount={logic.isSwitchingAccount}
      isModalOpen={logic.isModalOpen}
      userAccounts={logic.userAccounts}
      selectedClient={logic.selectedClient}
      isPasskeyPromptActive={logic.isPasskeyPromptActive}
      isSmsLoginAvailable={logic.isSmsLoginAvailable}
      handleSubmit={logic.handleSubmit}
      handleSelect={logic.handleSelect}
      handleModalConfirm={logic.handleModalConfirm}
      handleDiscoverablePasskeyLogin={logic.handleDiscoverablePasskeyLogin}
      toggleModal={logic.toggleModal}
      handleBack={logic.handleBack}
      handleRequestOTP={logic.handleRequestOTP}
      handleUsePassword={logic.handleUsePassword}
    />
  );
}

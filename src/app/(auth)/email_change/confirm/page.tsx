"use client";
import React, { Suspense } from "react";
import { Loading } from "@components/Loading";

import { EmailChangeConfirmView } from "./view";
import { useEmailChangeConfirmLogic } from "./hook/useEmailChangeConfirmLogic";

function EmailChangeConfirm() {
  const logic = useEmailChangeConfirmLogic();
  return <EmailChangeConfirmView {...logic} />;
}

export default function EmailChangeConfirmPage() {
  return (
    <Suspense fallback={<Loading size="regular" />}>
      <EmailChangeConfirm />
    </Suspense>
  );
}

"use client";

import { useProfileEditLogic } from "./hook";
import { ProfileEditView as Component } from "./view";

interface Props {
  params: Promise<{ uid: string }>;
}

export default function ProfileEditPage({ params }: Props) {
  const logic = useProfileEditLogic(params);
  return <Component {...logic} />;
}

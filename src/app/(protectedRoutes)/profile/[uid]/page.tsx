"use client";

import { useProfileViewLogic } from "./hook";
import { ProfileView as Component } from "./view";

interface Props {
  params: Promise<{ uid: string }>;
}

export default function ProfileViewPage({ params }: Props) {
  const logic = useProfileViewLogic(params);
  return <Component {...logic} />;
}

"use client";
import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { UserEditView } from "./view";
import { useUserEditLogic } from "./hooks";

interface UserEditPageProps {
  params: Promise<{ cuid: string; uid: string }>;
}

function UserEditPage({ params }: UserEditPageProps) {
  const { cuid, uid } = React.use(params);
  const logic = useUserEditLogic(cuid, uid);

  return <UserEditView cuid={cuid} uid={uid} userType={logic.userType} />;
}

export default withClientAccess(UserEditPage);

"use client";

import { withClientAccess } from "@hooks/permissionHOCs";

import { AccountSettingsView } from "./view";
import { useAccountSettingsLogic } from "./hooks";

function AccountPage({ params }: { params: Promise<{ cuid: string }> }) {
  const logic = useAccountSettingsLogic(params);

  return <AccountSettingsView {...logic} />;
}

export default withClientAccess(AccountPage, { navKey: "settings.client" });

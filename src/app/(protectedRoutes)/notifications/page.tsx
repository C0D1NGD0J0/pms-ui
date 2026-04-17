"use client";

import { withClientAccess } from "@hooks/permissionHOCs";

import { useNotificationsLogic } from "./hook";
import { NotificationsView as Component } from "./view";

function NotificationsPage() {
  const logic = useNotificationsLogic();
  return <Component {...logic} />;
}

export default withClientAccess(NotificationsPage);

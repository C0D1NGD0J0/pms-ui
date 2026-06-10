"use client";

import { useNotificationsLogic } from "./hook";
import { NotificationsView as Component } from "./view";

export default function NotificationsPage() {
  const logic = useNotificationsLogic();
  return <Component {...logic} />;
}

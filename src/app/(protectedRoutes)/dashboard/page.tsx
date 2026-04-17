"use client";

import { useDashboardLogic } from "./hook";
import { DashboardView as Component } from "./view";

export default function Dashboard() {
  const logic = useDashboardLogic();

  return <Component {...logic} />;
}

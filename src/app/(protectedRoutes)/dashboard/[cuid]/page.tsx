"use client";

import { use } from "react";

import { useDashboardLogic } from "./hook";
import { DashboardView as Component } from "./view";

interface DashboardPageProps {
  params: Promise<{ cuid: string }>;
}

export default function Dashboard({ params }: DashboardPageProps) {
  const { cuid } = use(params);
  const logic = useDashboardLogic(cuid);

  return <Component {...logic} />;
}

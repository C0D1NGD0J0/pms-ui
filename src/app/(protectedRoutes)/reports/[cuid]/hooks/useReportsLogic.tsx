"use client";

import { use } from "react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

interface ReportsLogicParams {
  params: Promise<{ cuid: string }>;
}

export function useReportsLogic({ params }: ReportsLogicParams) {
  const { cuid } = use(params);
  const permission = useUnifiedPermissions();

  return {
    cuid,
    permission,
  };
}

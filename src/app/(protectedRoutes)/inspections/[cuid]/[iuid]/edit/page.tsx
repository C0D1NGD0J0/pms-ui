"use client";

import React, { use } from "react";
import { Loading } from "@components/Loading";
import { withClientAccess } from "@hooks/permissionHOCs";

import { InspectionFormView } from "./view";
import { useInspectionFormLogic } from "./hooks";

interface InspectionEditPageProps {
  params: Promise<{ cuid: string; iuid: string }>;
}

function InspectionEditPage({ params }: InspectionEditPageProps) {
  const { iuid } = use(params);
  const logic = useInspectionFormLogic({ iuid });

  if (!logic.activeRoom) {
    return <Loading description="Loading inspection form..." />;
  }

  return <InspectionFormView {...logic} />;
}

export default withClientAccess(InspectionEditPage, {
  navKey: "inspections",
});

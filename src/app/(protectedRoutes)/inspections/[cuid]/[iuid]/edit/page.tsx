"use client";

import React, { use } from "react";
import { Loading } from "@components/Loading";
import { EmptyState } from "@components/EmptyState";
import { withClientAccess } from "@hooks/permissionHOCs";

import { InspectionFormView } from "./view";
import { useInspectionFormLogic } from "./hooks";

interface InspectionEditPageProps {
  params: Promise<{ cuid: string; iuid: string }>;
}

function InspectionEditPage({ params }: InspectionEditPageProps) {
  const { iuid } = use(params);
  const logic = useInspectionFormLogic({ iuid });

  if (logic.isLoading) {
    return <Loading description="Loading inspection form..." />;
  }

  if (logic.isError || !logic.inspection || !logic.activeRoom) {
    return (
      <EmptyState
        type="error"
        title="Inspection Not Found"
        description="The inspection could not be found or an error occurred. Please try again."
      />
    );
  }

  return <InspectionFormView {...logic} />;
}

export default withClientAccess(InspectionEditPage, {
  navKey: "inspections",
});

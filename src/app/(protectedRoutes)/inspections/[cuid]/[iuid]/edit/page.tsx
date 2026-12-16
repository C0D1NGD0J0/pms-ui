"use client";

import React, { use } from "react";
import { Loading } from "@components/Loading";
import { EmptyState } from "@components/EmptyState";
import { withClientAccess } from "@hooks/permissionHOCs";
import { InspectionStatus } from "@interfaces/inspection.interface";

import { InspectionFormView } from "./view";
import { useInspectionFormLogic } from "./hooks";

const NON_EDITABLE_STATUSES = [
  InspectionStatus.SUBMITTED,
  InspectionStatus.APPROVED,
  InspectionStatus.CANCELLED,
];

interface InspectionEditPageProps {
  params: Promise<{ cuid: string; iuid: string }>;
}

function InspectionEditPage({ params }: InspectionEditPageProps) {
  const { iuid } = use(params);
  const logic = useInspectionFormLogic({ iuid });

  if (logic.isLoading) {
    return <Loading description="Loading inspection form..." />;
  }

  if (logic.isError || !logic.inspection) {
    return (
      <EmptyState
        type="error"
        title="Inspection Not Found"
        description="The inspection could not be found or an error occurred. Please try again."
      />
    );
  }

  if (NON_EDITABLE_STATUSES.includes(logic.inspection.status)) {
    return (
      <EmptyState
        type="error"
        title="Inspection Cannot Be Edited"
        description={
          logic.inspection.status === InspectionStatus.CANCELLED
            ? "This inspection has been cancelled and can no longer be modified."
            : "This inspection has been submitted for review and can no longer be edited."
        }
      />
    );
  }

  return <InspectionFormView {...logic} />;
}

export default withClientAccess(InspectionEditPage, {
  navKey: "inspections",
  feature: "inspectionService",
});

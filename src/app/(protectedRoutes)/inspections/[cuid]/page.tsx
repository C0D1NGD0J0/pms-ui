"use client";

import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { InspectionListView } from "./view";
import { useInspectionListLogic } from "./hooks";

function InspectionsPage() {
  const logic = useInspectionListLogic();

  return <InspectionListView {...logic} />;
}

export default withClientAccess(InspectionsPage, {
  navKey: "inspections",
  feature: "inspectionService",
});

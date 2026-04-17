"use client";

import React from "react";
import { withClientAccess } from "@hooks/permissionHOCs";

import { NewServiceRequestView } from "./view";
import { useServiceRequestNewLogic } from "./hook";

interface NewServiceRequestPageProps {
  params: Promise<{ cuid: string }>;
}

function NewServiceRequestPage({ params }: NewServiceRequestPageProps) {
  const logic = useServiceRequestNewLogic({ params });

  return <NewServiceRequestView {...logic} />;
}

export default withClientAccess(NewServiceRequestPage);

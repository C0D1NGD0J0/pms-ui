"use client";
import { withClientAccess } from "@hooks/permissionHOCs";

import { PropertyDetailView } from "./view";
import { usePropertyDetailLogic } from "./hook";

interface PropertyShowProps {
  params: Promise<{ cuid: string; pid: string }>;
}

function PropertyShow({ params }: PropertyShowProps) {
  const logic = usePropertyDetailLogic({ params });
  return <PropertyDetailView {...logic} />;
}

export default withClientAccess(PropertyShow, { navKey: "properties" });

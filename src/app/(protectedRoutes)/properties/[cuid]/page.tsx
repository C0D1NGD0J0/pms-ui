"use client";
import { withClientAccess } from "@hooks/permissionHOCs";

import { PropertiesView } from "./view";
import { usePropertiesLogic } from "./hooks";

function Properties() {
  const logic = usePropertiesLogic();
  return <PropertiesView {...logic} />;
}

export default withClientAccess(Properties, { navKey: "properties" });

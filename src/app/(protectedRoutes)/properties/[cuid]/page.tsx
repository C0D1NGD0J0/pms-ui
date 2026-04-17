"use client";
import { withClientAccess } from "@src/hooks/permissionHOCs";

import { PropertiesView } from "./view";
import { usePropertiesLogic } from "./hook";

function Properties() {
  const logic = usePropertiesLogic();
  return <PropertiesView {...logic} />;
}

export default withClientAccess(Properties);

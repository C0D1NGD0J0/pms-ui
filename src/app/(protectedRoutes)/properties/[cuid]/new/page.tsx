"use client";

import { withClientAccess, PM_ROLES } from "@hooks/permissionHOCs";

import { CreatePropertyView } from "./view";
import { usePropertyCreateLogic } from "../hooks";

function CreateProperty() {
  const logic = usePropertyCreateLogic();
  return <CreatePropertyView {...logic} />;
}

export default withClientAccess(CreateProperty, {
  allowedRoles: [...PM_ROLES],
  navKey: "properties.create",
});

"use client";

import {
  withActiveSubscription,
  withClientAccess,
  PM_ROLES,
} from "@hooks/permissionHOCs";

import { CreatePropertyView } from "./view";
import { usePropertyCreateLogic } from "../hooks";

function CreateProperty() {
  const logic = usePropertyCreateLogic();
  return <CreatePropertyView {...logic} />;
}

export default withClientAccess(withActiveSubscription(CreateProperty), {
  allowedRoles: [...PM_ROLES],
  navKey: "properties.create",
});

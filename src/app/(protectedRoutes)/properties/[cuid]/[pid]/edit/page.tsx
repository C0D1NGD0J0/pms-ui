"use client";
import {
  withActiveSubscription,
  withClientAccess,
} from "@hooks/permissionHOCs";

import { EditPropertyView } from "./view";
import { usePropertyEditLogic } from "./hook";

interface EditPropertyProps {
  params: Promise<{ cuid: string; pid: string }>;
}

function EditProperty({ params }: EditPropertyProps) {
  const logic = usePropertyEditLogic({ params });
  return <EditPropertyView {...logic} />;
}

export default withClientAccess(withActiveSubscription(EditProperty), {
  navKey: "properties.create",
});

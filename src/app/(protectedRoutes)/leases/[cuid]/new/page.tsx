"use client";

import { AutoAdjustmentsConfirmModal } from "@leases/components";
import {
  withActiveSubscription,
  withClientAccess,
} from "@hooks/permissionHOCs";

import { LeaseFormView } from "./view";
import { useLeaseFormLogic } from "./hook";

interface CreateLeaseProps {
  params: Promise<{
    cuid: string;
  }>;
}

function CreateLease({ params }: CreateLeaseProps) {
  const logicProps = useLeaseFormLogic({ params });

  return (
    <>
      <LeaseFormView {...logicProps} />
      <AutoAdjustmentsConfirmModal {...logicProps.autoAdjustmentsConfirm} />
    </>
  );
}

export default withClientAccess(withActiveSubscription(CreateLease), {
  navKey: "leases.create",
});

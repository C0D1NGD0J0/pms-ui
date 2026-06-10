import React from "react";
import { InfoGrid } from "@components/InfoGrid";
import { formatDate } from "@src/utils/dateFormatter";

interface LeaseDetailsTabProps {
  leaseData: any;
}

export const LeaseDetailsTab: React.FC<LeaseDetailsTabProps> = ({
  leaseData,
}) => {
  const items = [
    { label: "Lease Number", value: leaseData.luid },
    { label: "Lease Type", value: leaseData.type },
    {
      label: "Start Date",
      value: leaseData.duration?.startDate
        ? formatDate(leaseData.duration.startDate, {
            displayFormat: "shortMonth",
          })
        : "N/A",
    },
    {
      label: "End Date",
      value: leaseData.duration?.endDate
        ? formatDate(leaseData.duration.endDate, {
            displayFormat: "shortMonth",
          })
        : "N/A",
    },
    {
      label: "Notice Period",
      value: leaseData.renewalOptions?.noticePeriodDays ?? "N/A",
    },
    {
      label: "Renewal Option",
      value: leaseData.renewalOptions?.autoRenew
        ? "Auto-Renew"
        : "No Auto-Renew",
    },
    {
      label: "Signed Date",
      value:
        leaseData.signatures?.length && leaseData.signatures[0].signedAt
          ? formatDate(leaseData.signatures[0].signedAt, {
              displayFormat: "shortMonth",
            })
          : "Not Signed",
    },
    {
      label: "Move-in Date",
      value: leaseData.duration?.moveInDate
        ? formatDate(leaseData.duration.moveInDate, {
            displayFormat: "shortMonth",
          })
        : "N/A",
    },
    {
      label: "Pets Allowed",
      value: leaseData.petPolicy?.allowed
        ? leaseData.petPolicy.maxPets != null
          ? `Allowed - ${leaseData.petPolicy.maxPets} Pets`
          : "Allowed"
        : "Not Allowed",
    },
    { label: "Parking Spaces", value: leaseData.parkingSpaces ?? 0 },
  ];

  return <InfoGrid items={items} />;
};

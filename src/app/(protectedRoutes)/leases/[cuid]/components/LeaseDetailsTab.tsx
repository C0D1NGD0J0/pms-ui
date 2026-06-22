import React from "react";
import { useTranslations } from "next-intl";
import { InfoGrid } from "@components/InfoGrid";
import { formatDate } from "@src/utils/dateFormatter";

interface LeaseDetailsTabProps {
  leaseData: any;
}

export const LeaseDetailsTab: React.FC<LeaseDetailsTabProps> = ({
  leaseData,
}) => {
  const t = useTranslations("leases");

  const items = [
    { label: t("leaseNumber"), value: leaseData.luid },
    { label: t("leaseType"), value: leaseData.type },
    {
      label: t("startDate"),
      value: leaseData.duration?.startDate
        ? formatDate(leaseData.duration.startDate, {
            displayFormat: "shortMonth",
          })
        : "N/A",
    },
    {
      label: t("endDate"),
      value: leaseData.duration?.endDate
        ? formatDate(leaseData.duration.endDate, {
            displayFormat: "shortMonth",
          })
        : "N/A",
    },
    {
      label: t("noticePeriod"),
      value: leaseData.renewalOptions?.noticePeriodDays ?? "N/A",
    },
    {
      label: t("renewalOption"),
      value: leaseData.renewalOptions?.autoRenew
        ? "Auto-Renew"
        : "No Auto-Renew",
    },
    {
      label: t("signedDate"),
      value:
        leaseData.signatures?.length && leaseData.signatures[0].signedAt
          ? formatDate(leaseData.signatures[0].signedAt, {
              displayFormat: "shortMonth",
            })
          : "Not Signed",
    },
    {
      label: t("moveInDate"),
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

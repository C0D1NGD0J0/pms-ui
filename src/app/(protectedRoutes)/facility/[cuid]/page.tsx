"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { useEntitlements } from "@hooks/contexts";
import { withClientAccess } from "@hooks/permissionHOCs";
import { UpgradeRequired } from "@components/UpgradeRequired/UpgradeRequired";

import { FacilityView } from "./view";
import { useFacilityPageLogic } from "./hooks";

interface FacilityPageProps {
  params: Promise<{ cuid: string }>;
}

function FacilityPage({ params }: FacilityPageProps) {
  const t = useTranslations("facility");
  const { hasFeature } = useEntitlements();
  const logic = useFacilityPageLogic({
    params,
    enabled: hasFeature("facilityWallet"),
  });

  if (!hasFeature("facilityWallet")) {
    return (
      <UpgradeRequired
        feature={t("page.title")}
        title={t("page.upgradeTitle")}
        message={t("page.upgradeMessage")}
      />
    );
  }

  return <FacilityView {...logic} />;
}

export default withClientAccess(FacilityPage, { navKey: "facility" });

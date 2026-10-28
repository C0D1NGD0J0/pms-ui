import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import { PageHeader } from "@components/PageElements";

interface InspectionPageShellProps {
  cuid: string;
  uid: string;
  iuid: string;
  title: string;
  subtitle: string;
  isMobile: boolean;
  handleBack: () => void;
  isBackDisabled?: boolean;
  children: React.ReactNode;
}

function buildBreadcrumbs(cuid: string, uid: string, iuid: string) {
  return [
    { title: "Dashboard", href: `/tenants/${cuid}/${uid}/dashboard` },
    { title: "Inspections", href: `/tenants/${cuid}/${uid}/inspections` },
    { title: `#INS-${iuid}` },
  ];
}

export function InspectionPageShell({
  cuid,
  uid,
  iuid,
  title,
  subtitle,
  isMobile,
  handleBack,
  isBackDisabled = false,
  children,
}: InspectionPageShellProps) {
  const headerActions = (
    <Button
      label="Back"
      className="btn btn-outline"
      icon={<Icon name="bx-arrow-back" />}
      onClick={handleBack}
      disabled={isBackDisabled}
    />
  );

  return (
    <div className="page-container">
      <div className="page inspection-detail resource-form">
        <PageHeader
          title={title}
          subtitle={subtitle}
          headerBtn={headerActions}
          breadcrumbItems={buildBreadcrumbs(cuid, uid, iuid)}
          withBreadcrumb={!isMobile}
        />
        {children}
      </div>
    </div>
  );
}

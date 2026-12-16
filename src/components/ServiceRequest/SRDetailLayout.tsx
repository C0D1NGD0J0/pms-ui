import React, { useMemo } from "react";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import type { TimelineItem } from "@components/Timeline";
import { SidebarLayout } from "@components/SidebarLayout";
import type { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";
import {
  buildServiceRequestTimeline,
  SRPortalRole,
} from "@utils/timelineBuilders";

import { SRDetailHeader } from "./SRDetailHeader";
import { SRTimelinePanel } from "./SRTimelinePanel";

export interface SRDetailLayoutProps {
  request: MaintenanceRequest | null;
  isLoading: boolean;
  role: SRPortalRole;
  breadcrumbItems?: { title: string; href?: string }[];
  headerActions?: React.ReactNode;
  sidebarPanels?: React.ReactNode;
  children: React.ReactNode;
  modals?: React.ReactNode;
  onBack: () => void;
}

export function SRDetailLayout({
  request,
  isLoading,
  role,
  breadcrumbItems,
  headerActions,
  sidebarPanels,
  children,
  modals,
  onBack,
}: SRDetailLayoutProps) {
  const timeline = useMemo<TimelineItem[]>(
    () => (request ? buildServiceRequestTimeline(request, role) : []),
    [request, role]
  );

  if (isLoading) {
    return <Loading description="Loading request..." size="regular" />;
  }

  if (!request) {
    return (
      <EmptyState
        type="error"
        title="Request not found"
        description="This service request does not exist or you do not have access."
        action={
          <Button
            label="Go Back"
            className="btn btn-primary"
            onClick={onBack}
          />
        }
      />
    );
  }

  return (
    <div className="page-container">
      <div className="page mr-detail-page">
        {breadcrumbItems && (
          <PageHeader title="" breadcrumbItems={breadcrumbItems} />
        )}

        <SRDetailHeader
          title={request.title}
          status={request.status}
          priority={request.priority}
          mruid={request.mruid}
          category={request.category}
          propertyAddress={request.propertyAddress}
          actions={headerActions}
        />

        <SidebarLayout
          stackBelow="md"
          sidebar={
            <div className="tsr-sidebar">
              <SRTimelinePanel items={timeline} />
              {sidebarPanels}
            </div>
          }
        >
          <div className="tsr-main">{children}</div>
        </SidebarLayout>

        {modals}
      </div>
    </div>
  );
}

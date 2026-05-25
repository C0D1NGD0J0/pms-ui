import React from "react";
import { Icon } from "@components/Icon";
import { PriorityBadge, StatusBadge } from "@components/Badge";
import type {
  MRCategory,
  MRPriority,
  MRStatus,
} from "@interfaces/maintenanceRequest.interface";
import {
  MR_STATUS_BADGE_MAP as STATUS_BADGE_MAP,
  MR_CATEGORY_LABEL as CATEGORY_LABEL,
  MR_STATUS_LABEL as STATUS_LABEL,
} from "@utils/statusMaps";

export interface SRDetailHeaderProps {
  title: string;
  status: string;
  priority: string;
  mruid: string;
  category: string;
  propertyAddress?: string;
  actions?: React.ReactNode;
}

export function SRDetailHeader({
  title,
  status,
  priority,
  mruid,
  category,
  propertyAddress,
  actions,
}: SRDetailHeaderProps) {
  return (
    <div className="mr-request-header">
      <div className="mr-request-header__info">
        <h1 className="mr-request-header__title">
          {title}
          <StatusBadge status={STATUS_BADGE_MAP[status as MRStatus]}>
            {STATUS_LABEL[status as MRStatus]}
          </StatusBadge>
          <PriorityBadge priority={priority as MRPriority} />
        </h1>
        <div className="mr-request-header__meta">
          <span className="mr-ref-chip-dark">{mruid}</span>
          <span className="mr-dot-sep" />
          <Icon name="bx-category" />
          {CATEGORY_LABEL[category as MRCategory]}
          {propertyAddress && (
            <>
              <span className="mr-dot-sep" />
              <Icon name="bx-map" />
              {propertyAddress}
            </>
          )}
        </div>
      </div>
      {actions && <div className="mr-request-header__actions">{actions}</div>}
    </div>
  );
}

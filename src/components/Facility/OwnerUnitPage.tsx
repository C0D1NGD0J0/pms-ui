import React from "react";
import { Loading } from "@components/Loading";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";

import { OwnedUnitPickerProps, OwnerUnitPicker } from "./OwnerUnitPicker";

interface OwnerUnitPageProps extends OwnedUnitPickerProps {
  // Shown instead of the page when there's nothing to show for the picked unit
  empty: { icon: string; title: string; description: string };
  children: React.ReactNode;
  isLoading: boolean;
  subtitle?: string;
  isEmpty: boolean;
  title: string;
}

/** Owner portal page shell: header, unit picker, loading and empty states. */
export function OwnerUnitPage({
  isLoading,
  children,
  subtitle,
  isEmpty,
  empty,
  title,
  ...picker
}: OwnerUnitPageProps) {
  const header = (
    <>
      <PageHeader title={title} subtitle={subtitle} withBreadcrumb={false} />
      <OwnerUnitPicker {...picker} />
    </>
  );

  if (isLoading) {
    return (
      <div className="page">
        {header}
        <Loading size="regular" />
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="page">
        {header}
        <div className="page-content">
          <EmptyState
            icon={{ name: empty.icon, variant: "boxicon" }}
            title={empty.title}
            description={empty.description}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      {header}
      {children}
    </div>
  );
}

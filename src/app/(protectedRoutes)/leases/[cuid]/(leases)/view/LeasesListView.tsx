"use client";

import React, { useState } from "react";
import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { CardGrid, Card } from "@components/Cards";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { TableColumn, Table } from "@components/Table";
import { PanelsWrapper, Panel } from "@components/Panel";
import { FilterOption } from "@interfaces/common.interface";
import { LeaseListItem } from "@interfaces/lease.interface";

interface LeasesListViewProps {
  cuid: string;
  leases: LeaseListItem[];
  totalCount: number;
  isLoading: boolean;
  pagination: {
    page: number;
    limit: number;
    total?: number;
    order?: "asc" | "desc" | "";
  };
  filters: Record<string, unknown>;
  filterOptions: FilterOption[];
  handleSortDirectionChange: (direction: "asc" | "desc") => void;
  handlePageChange: (page: number, pageSize?: number) => void;
  handleFilterChange: (key: string, value: unknown) => void;
  handleSearch: (term: string) => void;
  insightData: Array<{
    id?: string;
    title: string;
    value: string | number;
    icon?: React.ReactNode;
    description?: React.ReactNode;
    color?: "default" | "success" | "warning" | "danger" | "revenue";
  }>;
  leaseColumns: TableColumn<LeaseListItem>[];
  isSubscriptionActive: boolean;
  canCreateLease: boolean;
}

export function LeasesListView({
  cuid,
  leases,
  totalCount,
  isLoading,
  pagination,
  filters,
  filterOptions,
  handleSortDirectionChange,
  handlePageChange,
  handleFilterChange,
  handleSearch,
  insightData,
  leaseColumns,
  isSubscriptionActive,
  canCreateLease,
}: LeasesListViewProps) {
  const [searchValue, setSearchValue] = useState("");
  const t = useTranslations("leases");

  const emptyState = (
    <EmptyState
      icon={{ name: "bx-file", variant: "boxicon" }}
      title={t("noLeases")}
      description="Create your first lease to start managing tenants."
      action={
        canCreateLease ? (
          <Link
            href={`/leases/${cuid}/new`}
            className="btn btn-primary btn-sm"
            trackingData={{
              event: "add_lease_click",
              category: "lease",
              label: "leases_empty_state",
            }}
          >
            <Icon name="bx-plus" />
            {t("newLease")}
          </Link>
        ) : undefined
      }
    />
  );

  return (
    <div className="page leases">
      <PageHeader
        title={t("pageTitle")}
        headerBtn={
          isSubscriptionActive && canCreateLease ? (
            <Link
              href={`/leases/${cuid}/new`}
              className="btn btn-primary"
              trackingData={{
                event: "add_lease_click",
                category: "lease",
                label: "leases_list_page",
              }}
            >
              <Icon name="bx-plus" />
              {t("newLease")}
            </Link>
          ) : undefined
        }
      />

      <CardGrid>
        {insightData.map((card) => (
          <Card
            key={card.id}
            label={card.title}
            value={card.value}
            icon={card.icon}
            description={card.description}
            color={card.color}
          />
        ))}
      </CardGrid>

      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table
              tableVariant="alt-2"
              columns={leaseColumns}
              dataSource={leases}
              loading={isLoading}
              showRowNumbers={true}
              searchOpts={{
                isVisible: true,
                value: searchValue,
                placeholder: t("search"),
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  setSearchValue(e.target.value);
                  handleSearch(e.target.value);
                },
              }}
              filterOpts={{
                isVisible: true,
                value: (filters?.status as string) || "",
                options: filterOptions,
                onFilterChange: (value: string) => {
                  handleFilterChange("status", value);
                },
                sortDirection:
                  (pagination?.order as "asc" | "desc" | "") || "desc",
                onSortDirectionChange: () => {
                  const newDirection =
                    pagination?.order === "asc" ? "desc" : "asc";
                  handleSortDirectionChange(newDirection);
                },
              }}
              pagination={{
                current: pagination?.page || 1,
                pageSize: pagination?.limit || 10,
                total: totalCount,
                onChange: handlePageChange,
              }}
              rowKey="luid"
              withHeader
              headerTitle={t("portfolio")}
              emptyText={emptyState}
            />
          </Panel>
        </PanelsWrapper>
      </div>
    </div>
  );
}

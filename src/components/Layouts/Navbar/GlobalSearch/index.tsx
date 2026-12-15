"use client";
import { Icon } from "@components/Icon";
import { Panel } from "@components/Panel";
import { useAuth } from "@store/auth.store";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Modal } from "@components/FormElements";
import { TableColumn, Table } from "@components/Table";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import { canStaffAccessNav, NavigationKey } from "@utils/permissions";
import React, { ChangeEvent, useEffect, useState, useRef } from "react";
import {
  GlobalSearchResultType,
  IGlobalSearchResult,
} from "@interfaces/search.interface";

import { useGlobalSearch } from "./useGlobalSearch";

type SearchRow = IGlobalSearchResult & { rowId: string };

const ALL_TYPES = "all";

const RESULT_TYPE_ICONS: Record<GlobalSearchResultType, string> = {
  property: "bx-building-house",
  tenant: "bx-user",
  staff: "bx-id-card",
  vendor: "bx-briefcase",
  lease: "bx-file",
  serviceRequest: "bx-wrench",
};

// The same checks as each result's page (withClientAccess), so a result never opens a
// page the user can't see: staff need the page's department access, and some need a plan feature
const RESULT_TYPE_ACCESS: Record<
  GlobalSearchResultType,
  { navKey: NavigationKey; feature?: string }
> = {
  property: { navKey: "properties" },
  tenant: { navKey: "users.tenants" },
  staff: { navKey: "users.employees" },
  vendor: { navKey: "users.vendors", feature: "vendorManagement" },
  lease: { navKey: "leases" },
  serviceRequest: {
    navKey: "service_requests",
    feature: "maintenanceRequestService",
  },
};

const getResultUrl = (cuid: string, result: IGlobalSearchResult) => {
  switch (result.type) {
    case "property":
      return `/properties/${cuid}/${result.id}`;
    case "tenant":
      return `/users/${cuid}/tenants/${result.id}`;
    case "staff":
      return `/users/${cuid}/staff/${result.id}`;
    case "vendor":
      return `/users/${cuid}/vendors/${result.id}`;
    case "lease":
      return `/leases/${cuid}/${result.id}`;
    case "serviceRequest":
      return `/service_requests/${cuid}/${result.id}`;
  }
};

export const GlobalSearch: React.FC = () => {
  const t = useTranslations("nav.search");
  const router = useRouter();
  const { user } = useAuth();
  const cuid = user?.client?.cuid || "";

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState(ALL_TYPES);
  const modalBodyRef = useRef<HTMLDivElement>(null);

  const { results, isSearching, isSearchable } = useGlobalSearch(cuid, query);
  const { hasFeature } = useEntitlements();
  // Records may outlive a downgrade or a department change; hide what can't be opened
  const canOpenType = (type: GlobalSearchResultType) => {
    const { navKey, feature } = RESULT_TYPE_ACCESS[type];
    if (feature && !hasFeature(feature)) return false;
    if (user?.client?.role !== "staff") return true;
    return canStaffAccessNav(user?.employeeInfo?.department, navKey);
  };

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen(true);
      }
    };
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  // Table's header owns the search input, so focus it once the modal mounts
  useEffect(() => {
    if (!isOpen) return;
    modalBodyRef.current
      ?.querySelector<HTMLInputElement>(".search-input")
      ?.focus();
  }, [isOpen]);

  const handleClose = () => {
    setIsOpen(false);
    setQuery("");
    setTypeFilter(ALL_TYPES);
  };

  const handleOpenResult = (result: IGlobalSearchResult) => {
    router.push(getResultUrl(cuid, result));
    handleClose();
  };

  const rows: SearchRow[] = results
    .filter((result) => canOpenType(result.type))
    .filter((result) => typeFilter === ALL_TYPES || result.type === typeFilter)
    .map((result) => ({ ...result, rowId: `${result.type}:${result.id}` }));

  const columns: TableColumn<SearchRow>[] = [
    {
      title: t("columns.type"),
      dataIndex: "type",
      width: 180,
      render: (type: GlobalSearchResultType) => (
        <span className="global-search__type">
          <Icon name={RESULT_TYPE_ICONS[type]} />
          {t(`types.${type}`)}
        </span>
      ),
    },
    { title: t("columns.name"), dataIndex: "title" },
    { title: t("columns.details"), dataIndex: "subtitle" },
    { title: t("columns.status"), dataIndex: "status", isStatus: true },
  ];

  const typeFilterOptions = [
    { label: t("filterAll"), value: ALL_TYPES },
    ...(Object.keys(RESULT_TYPE_ICONS) as GlobalSearchResultType[])
      .filter(canOpenType)
      .map((type) => ({ label: t(`types.${type}`), value: type })),
  ];

  return (
    <>
      <input
        type="search"
        name="navbar-search-input"
        placeholder={t("placeholder")}
        className="navbar-search__input"
        readOnly
        onClick={() => setIsOpen(true)}
        onKeyDown={(e) => e.key === "Enter" && setIsOpen(true)}
      />

      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        size="large"
        className="global-search"
        destroyOnHidden
      >
        <Modal.Header title={t("title")} onClose={handleClose} />
        <Modal.Content>
          <div ref={modalBodyRef}>
            <Panel variant="alt-2">
              <Table
                tableVariant="alt-2"
                columns={columns}
                dataSource={rows}
                rowKey="rowId"
                loading={isSearching}
                pagination={false}
                withHeader
                searchOpts={{
                  isVisible: true,
                  value: query,
                  placeholder: t("inputPlaceholder"),
                  onChange: (e: ChangeEvent<HTMLInputElement>) =>
                    setQuery(e.target.value),
                }}
                filterOpts={{
                  value: typeFilter,
                  isVisible: true,
                  options: typeFilterOptions,
                  onFilterChange: setTypeFilter,
                  // Type filter only — no sort to toggle
                  sortDirection: "",
                }}
                emptyText={
                  isSearchable ? t("noResults", { query }) : t("minLength")
                }
                antTableProps={{
                  onRow: (record) => ({
                    onClick: () => handleOpenResult(record),
                  }),
                }}
              />
            </Panel>
          </div>
        </Modal.Content>
      </Modal>
    </>
  );
};

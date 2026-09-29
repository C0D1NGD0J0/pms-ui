import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { Table } from "@components/Table";
import { useTranslations } from "next-intl";
import { ChangeEvent, useState } from "react";
import { Button } from "@components/FormElements";
import { IUnit } from "@interfaces/unit.interface";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { PanelsWrapper, Panel } from "@components/Panel";
import { UsageIndicator } from "@components/UsageIndicator";
import { FilterOption } from "@interfaces/common.interface";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { PropertyChangesModal, AllUnitsModal } from "@components/Property";
import { CsvUploadConfig, CsvUploadModal } from "@components/CsvUploadModal";

interface PropertiesViewProps {
  client: { cuid: string } | null;
  permissions: ReturnType<typeof useUnifiedPermissions>;
  properties: any[];
  totalCount: number;
  pagination: {
    page: number;
    limit: number;
    sortBy?: string;
    order?: "" | "asc" | "desc";
  };
  filterOptions: FilterOption[];
  isCsvModalOpen: boolean;
  csvUploadConfig: CsvUploadConfig;
  selectedProperty: any;
  isChangesModalOpen: boolean;
  propertyColumns: any[];
  selectedPropertyForUnits: { pid: string; unitInfo: any } | null;
  modalUnits: IUnit[];
  isLoadingUnits: boolean;
  openCsvModal: () => void;
  closeCsvModal: () => void;
  closeChangesModal: () => void;
  handleModalSuccess: () => void;
  closeUnitsModal: () => void;
  handleUnitClick: (unit: IUnit) => void;
  handlePageChange: (page: number) => void;
  handleSortByChange: (value: string) => void;
  handleSortDirectionChange: () => void;
  handleSearch: (search: string) => void;
}

export function PropertiesView({
  client,
  permissions,
  properties,
  totalCount,
  pagination,
  filterOptions,
  isCsvModalOpen,
  csvUploadConfig,
  selectedProperty,
  isChangesModalOpen,
  propertyColumns,
  selectedPropertyForUnits,
  modalUnits,
  isLoadingUnits,
  openCsvModal,
  closeCsvModal,
  closeChangesModal,
  handleModalSuccess,
  closeUnitsModal,
  handleUnitClick,
  handlePageChange,
  handleSortByChange,
  handleSortDirectionChange,
  handleSearch,
}: PropertiesViewProps) {
  const t = useTranslations("properties");
  const tc = useTranslations("common.actions");

  const [searchValue, setSearchValue] = useState("");

  const emptyState = (
    <EmptyState
      icon={{ name: "bx-building-house", variant: "boxicon" }}
      title={t("noProperties")}
      description={t("noPropertiesDesc")}
      action={
        permissions.isManagerOrAbove ? (
          <div className="flex-row gap-sm align-items-center">
            <Button
              label={tc("upload") + " CSV"}
              onClick={openCsvModal}
              icon={<Icon name="bx-upload" />}
              className="btn btn-primary btn-sm"
              disabled={!permissions.isSubscriptionActive}
            />
            <Link
              href={`/properties/${client?.cuid}/new`}
              className="btn btn-default btn-sm"
              requiresCapacity="property"
            >
              <Icon name="bx-plus-circle" />
              {t("addManually")}
            </Link>
          </div>
        ) : undefined
      }
    />
  );

  if (!client?.cuid) {
    return <div className="page properties">No client selected.</div>;
  }

  return (
    <div className="page properties">
      <PageHeader
        title={t("pageTitle")}
        headerBtn={
          permissions.isManagerOrAbove ? (
            <>
              <Button
                label={tc("upload") + " CSV"}
                onClick={openCsvModal}
                icon={<Icon name="bx-upload" />}
                className="btn btn-secondary mr-2"
                disabled={!permissions.isSubscriptionActive}
              />

              <Link
                href={`/properties/${client.cuid}/new`}
                className="btn btn-primary"
                requiresCapacity="property"
                trackingData={{
                  event: "add_property_click",
                  category: "property",
                  label: "properties_list_page",
                }}
              >
                <Icon name="bx-plus-circle" />
                {t("addProperty")}
              </Link>
            </>
          ) : undefined
        }
      />

      {permissions.isManagerOrAbove && <UsageIndicator resource="property" />}

      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <Table
              tableVariant="alt-2"
              columns={propertyColumns}
              dataSource={properties}
              showRowNumbers={true}
              searchOpts={{
                isVisible: true,
                value: searchValue,
                onChange: (e: ChangeEvent<HTMLInputElement>) => {
                  setSearchValue(e.target.value);
                  handleSearch(e.target.value);
                },
                placeholder: t("search"),
              }}
              filterOpts={{
                value: pagination.sortBy || "",
                isVisible: true,
                options: filterOptions,
                onFilterChange: (value: string) => {
                  handleSortByChange(value);
                },
                sortDirection: pagination.order,
                onSortDirectionChange: handleSortDirectionChange,
              }}
              pagination={{
                total: totalCount,
                current: pagination.page,
                pageSize: pagination.limit,
                onChange: (page: number) => {
                  handlePageChange(page);
                },
              }}
              rowKey="pid"
              withHeader
              emptyText={emptyState}
            />
          </Panel>
        </PanelsWrapper>
      </div>
      <CsvUploadModal
        isOpen={isCsvModalOpen}
        onClose={closeCsvModal}
        config={csvUploadConfig}
      />
      <AllUnitsModal
        isOpen={!!selectedPropertyForUnits}
        onClose={closeUnitsModal}
        units={modalUnits}
        isLoading={isLoadingUnits}
        unitsStats={selectedPropertyForUnits?.unitInfo}
        onUnitClick={handleUnitClick}
        hideFinancials={
          permissions.isStaff &&
          permissions.inDepartment(["security", "maintenance"])
        }
      />
      {selectedProperty && (
        <PropertyChangesModal
          visible={isChangesModalOpen}
          property={selectedProperty}
          permission={permissions}
          pendingChanges={selectedProperty.pendingChangesPreview}
          requesterName={
            selectedProperty.approvalDetails?.requestedBy?.name ||
            "Unknown User"
          }
          onSuccess={handleModalSuccess}
          onCancel={closeChangesModal}
        />
      )}
    </div>
  );
}

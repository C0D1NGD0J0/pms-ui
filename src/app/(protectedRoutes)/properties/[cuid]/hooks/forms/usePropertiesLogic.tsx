"use client";
import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { useState, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "@store/auth.store";
import { useRouter } from "next/navigation";
import { IUnit } from "@interfaces/unit.interface";
import { IPropertyDocument } from "@src/interfaces";
import { StatusBadge } from "@src/components/Badge";
import { useEntitlements } from "@src/hooks/contexts";
import { renderTruncatedText } from "@src/components/Utils";
import { OCCUPANCY_STATUS_LABEL } from "@src/utils/statusMaps";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { useGetAllProperties, useGetPropertyUnits } from "@properties/hooks";
import { getPropertyCsvUploadConfig } from "@properties/utils/csvUploadConfig";

export function usePropertiesLogic() {
  const { client } = useAuth();
  const router = useRouter();
  const tCsv = useTranslations("properties.csvUpload");
  const permissions = useUnifiedPermissions();
  const { canCreate, showUpgradeModal } = useEntitlements();
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  const [isChangesModalOpen, setIsChangesModalOpen] = useState(false);
  const [selectedPropertyForUnits, setSelectedPropertyForUnits] = useState<{
    pid: string;
    unitInfo: any;
  } | null>(null);

  const {
    filterOptions,
    properties,
    totalCount,
    pagination,
    handleSortDirectionChange,
    handlePageChange,
    handleSortByChange,
    handleSearch,
    refetch,
  } = useGetAllProperties(client?.cuid || "");

  const { data: unitsData, isLoading: isLoadingUnits } = useGetPropertyUnits(
    client?.cuid || "",
    selectedPropertyForUnits?.pid || "",
    { page: 1, limit: 100 },
    { enabled: !!selectedPropertyForUnits?.pid && !!client?.cuid }
  );

  const modalUnits = useMemo<IUnit[]>(() => {
    if (!unitsData) return [];
    if ("pages" in unitsData) {
      return (unitsData as any).pages.flatMap((p: any) => p?.items ?? []);
    }
    return [];
  }, [unitsData]);

  const openCsvModal = () => {
    if (!canCreate("property")) {
      showUpgradeModal(
        "You've reached your property limit. Please upgrade your plan to import more properties."
      );
      return;
    }
    setIsCsvModalOpen(true);
  };

  const closeCsvModal = () => {
    setIsCsvModalOpen(false);
  };

  const openChangesModal = (property: any) => {
    setSelectedProperty(property);
    setIsChangesModalOpen(true);
  };

  const closeChangesModal = () => {
    setSelectedProperty(null);
    setIsChangesModalOpen(false);
  };

  const handleModalSuccess = () => {
    closeChangesModal();
    refetch();
  };

  const openUnitsModal = (record: any) => {
    setSelectedPropertyForUnits({ pid: record.pid, unitInfo: record.unitInfo });
  };

  const closeUnitsModal = () => setSelectedPropertyForUnits(null);

  const handleUnitClick = (unit: IUnit) => {
    if (!selectedPropertyForUnits) return;
    closeUnitsModal();
    router.push(
      `/properties/${client?.cuid}/${selectedPropertyForUnits.pid}/units/${unit.puid}`
    );
  };

  const propertyColumns = [
    {
      title: "Name",
      dataIndex: "name",
      render: (name: string, record: IPropertyDocument) => {
        return (
          <Link href={`/properties/${client?.cuid}/${record.pid}`}>
            {renderTruncatedText(name, "120px")}
          </Link>
        );
      },
    },
    {
      title: "Property Type",
      dataIndex: "propertyType",
      render: (type: string) => type.charAt(0).toUpperCase() + type.slice(1),
    },
    {
      title: "Address",
      dataIndex: "address",
      render: (address: any) => {
        return renderTruncatedText(address.fullAddress, "150px");
      },
    },
    {
      title: "Occupancy",
      dataIndex: "occupancyStatus",
      render: (status: keyof typeof OCCUPANCY_STATUS_LABEL) => {
        return (
          <StatusBadge status={OCCUPANCY_STATUS_LABEL[status].status}>
            {renderTruncatedText(OCCUPANCY_STATUS_LABEL[status].label, "80px")}
          </StatusBadge>
        );
      },
    },
    ...(permissions.isManagerOrAbove
      ? [
          {
            title: "Review",
            dataIndex: "pendingChangesPreview",
            render: (pendingChanges: any, record: IPropertyDocument) => {
              if (!pendingChanges || !permissions.isManagerOrAbove)
                return "N/A";
              return (
                <div className="flex items-center gap-2">
                  <Icon
                    name="bx-search-alt"
                    className="primary"
                    onClick={() => openChangesModal(record)}
                  />
                </div>
              );
            },
          },
        ]
      : []),
    {
      title: "Units",
      dataIndex: "unitInfo",
      render: (_: any, record: IPropertyDocument) => {
        const count: number = record.unitInfo?.currentUnits ?? 0;
        if (count === 0) return <span className="text-muted">—</span>;
        return (
          <div
            className="property-specs property-specs--clickable"
            title="View all units"
            onClick={(e) => {
              e.stopPropagation();
              openUnitsModal(record);
            }}
          >
            <span className="property-specs__item">
              <Icon name="bx-buildings" />
              {count} {count === 1 ? "unit" : "units"}
            </span>
          </div>
        );
      },
    },
    {
      title: "Action",
      dataIndex: "pid",
      render: (pid: string, record: IPropertyDocument) => {
        const show =
          permissions.isManagerOrAbove ||
          permissions.isOwner("sub", record.createdBy as any);
        return (
          <div className="table-actions">
            <Link
              href={`/properties/${client?.cuid}/${pid}`}
              className="action-icon view-icon success"
              title="View Property"
            >
              <Icon name="bx-show" />
            </Link>
            {show && client?.cuid && (
              <Link
                href={`/properties/${client.cuid}/${pid}/edit`}
                className="action-icon edit-icon primary"
                title="Edit Property"
              >
                <Icon name="bx-edit" />
              </Link>
            )}
          </div>
        );
      },
    },
  ];

  // Imports finish in a background job; refresh the list when one completes
  const csvUploadConfig = getPropertyCsvUploadConfig(
    client?.cuid || "",
    tCsv,
    ({ action, stage }) => {
      if (action === "import" && stage === "completed") refetch();
    }
  );

  return {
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
  };
}

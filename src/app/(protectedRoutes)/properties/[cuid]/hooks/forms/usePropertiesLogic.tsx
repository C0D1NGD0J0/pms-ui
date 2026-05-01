"use client";
import { Link } from "@components/Link";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { IUnit } from "@interfaces/unit.interface";
import { useEntitlements } from "@src/hooks/contexts";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { useGetAllProperties, useGetPropertyUnits } from "@properties/hooks";

export function usePropertiesLogic() {
  const { client } = useAuth();
  const router = useRouter();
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
        if (address.state !== address.city) {
          return `${address.street}, ${address.city}, ${address.state}, ${address.country}`;
        }
        return `${address.street}, ${address.city}, ${address.country}`;
      },
    },
    {
      title: "Details",
      dataIndex: "specifications",
      render: (specs: any, record: any) => {
        const isNonResidential =
          record.propertyType === "commercial" ||
          record.propertyType === "industrial";
        return (
          <div className="property-specs">
            {!isNonResidential && (
              <span className="property-specs__item">
                <i className="bx bx-bed success" /> {specs?.bedrooms || 0}
              </span>
            )}
            {!isNonResidential && (
              <span className="property-specs__item">
                <i className="bx bx-bath warning" /> {specs?.bathrooms || 0}
              </span>
            )}
            <span className="property-specs__item">
              <i className="bx bx-area primary" /> {specs?.totalArea || 0} sq ft
            </span>
          </div>
        );
      },
    },
    { title: "Status", dataIndex: "status", isStatus: true },
    ...(permissions.isManagerOrAbove
      ? [
          {
            title: "Review",
            dataIndex: "pendingChangesPreview",
            render: (pendingChanges: any, record: any) => {
              if (!pendingChanges || !permissions.isManagerOrAbove)
                return "N/A";
              return (
                <div className="flex items-center gap-2">
                  <i
                    className="bx bx-search-alt primary"
                    onClick={() => openChangesModal(record)}
                  ></i>
                </div>
              );
            },
          },
        ]
      : []),
    {
      title: "Units",
      dataIndex: "unitInfo",
      render: (_: any, record: any) => {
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
              <i className="bx bx-buildings" />
              {count} {count === 1 ? "unit" : "units"}
            </span>
          </div>
        );
      },
    },
    {
      title: "Action",
      dataIndex: "pid",
      render: (pid: string, record: any) => {
        const show =
          permissions.isManagerOrAbove ||
          permissions.isOwner("sub", record.createdBy);
        return (
          <div className="table-actions">
            <Link
              href={`/properties/${client?.cuid}/${pid}`}
              className="action-icon view-icon success"
              title="View Property"
            >
              <i className="bx bx-show"></i>
            </Link>
            {show && client?.cuid && (
              <Link
                href={`/properties/${client.cuid}/${pid}/edit`}
                className="action-icon edit-icon primary"
                title="Edit Property"
              >
                <i className="bx bx-edit"></i>
              </Link>
            )}
          </div>
        );
      },
    },
  ];

  return {
    client,
    permissions,
    properties,
    totalCount,
    pagination,
    filterOptions,
    isCsvModalOpen,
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

"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { useCallback, useState } from "react";
import { InspectionType, IInspection } from "@interfaces/inspection.interface";

import { useGetInspections } from "../queries";
import { useCreateInspection } from "../mutations";
import { useScheduleForm } from "./useScheduleForm";

const TYPE_FILTER_OPTIONS = [
  { label: "All Types", value: "all" },
  { label: "Move-In", value: InspectionType.MOVE_IN },
  { label: "Move-Out", value: InspectionType.MOVE_OUT },
  { label: "Routine", value: InspectionType.ROUTINE },
];

export function useInspectionListLogic() {
  const { client } = useAuth();
  const cuid = client?.cuid || "";
  const router = useRouter();

  const {
    inspections,
    totalCount,
    isLoading,
    pagination,
    handlePageChange,
    handleSearch: handleTableSearch,
    handleFilterChange,
    refetch,
  } = useGetInspections(cuid);

  const createInspection = useCreateInspection(cuid);

  const {
    form: scheduleForm,
    selectedLeaseInfo,
    leaseOptions,
    inspectorOptions,
    resetForm,
  } = useScheduleForm();

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [sortDirection, setSortDirection] = useState<"" | "asc" | "desc">("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSearch = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setSearchQuery(value);
      handleTableSearch(value);
    },
    [handleTableSearch]
  );

  const handleTypeFilter = useCallback(
    (value: string) => {
      setTypeFilter(value);
      handleFilterChange("type", value === "all" ? "" : value);
    },
    [handleFilterChange]
  );

  const handleSortDirectionChange = useCallback(() => {
    setSortDirection((prev) => {
      const next = prev === "" ? "asc" : prev === "asc" ? "desc" : "";
      handleFilterChange("sortDirection", next);
      return next;
    });
  }, [handleFilterChange]);

  const handleRowClick = useCallback(
    (record: IInspection) => {
      router.push(`/inspections/${cuid}/${record.iuid}`);
    },
    [router, cuid]
  );

  const handleOpenModal = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    resetForm();
  }, [resetForm]);

  const handleSchedule = useCallback(() => {
    const validation = scheduleForm.validate();
    if (validation.hasErrors) return;

    createInspection.mutate(
      {
        type: scheduleForm.values.type as InspectionType,
        leaseId: scheduleForm.values.leaseId,
        scheduledDate: scheduleForm.values.scheduledDate,
        inspectorId: scheduleForm.values.inspectorId || undefined,
        overallNotes: scheduleForm.values.notes
          ? { text: scheduleForm.values.notes, html: scheduleForm.values.notes }
          : undefined,
        refundDeposit: scheduleForm.values.refundDeposit || undefined,
      },
      {
        onSuccess: () => {
          handleCloseModal();
          refetch();
        },
      }
    );
  }, [scheduleForm, createInspection, handleCloseModal, refetch]);

  return {
    cuid,
    inspections,
    totalCount,
    isLoading,
    pagination,
    searchQuery,
    typeFilter,
    sortDirection,
    typeFilterOptions: TYPE_FILTER_OPTIONS,
    isModalOpen,
    scheduleType: scheduleForm.values.type,
    scheduleLease: scheduleForm.values.leaseId,
    scheduleDate: scheduleForm.values.scheduledDate,
    scheduleInspector: scheduleForm.values.inspectorId || "",
    scheduleNotes: scheduleForm.values.notes || "",
    refundDeposit: scheduleForm.values.refundDeposit || false,
    selectedLeaseInfo,
    leaseOptions,
    inspectorOptions,
    handleSearch,
    handlePageChange,
    handleTypeFilter,
    handleSortDirectionChange,
    handleRowClick,
    handleOpenModal,
    handleCloseModal,
    handleSchedule,
    setScheduleType: (value: string) =>
      scheduleForm.setFieldValue("type", value),
    setScheduleLease: (value: string) =>
      scheduleForm.setFieldValue("leaseId", value),
    setScheduleDate: (value: string) =>
      scheduleForm.setFieldValue("scheduledDate", value),
    setScheduleInspector: (value: string) =>
      scheduleForm.setFieldValue("inspectorId", value),
    setScheduleNotes: (value: string) =>
      scheduleForm.setFieldValue("notes", value),
    setRefundDeposit: (value: boolean) =>
      scheduleForm.setFieldValue("refundDeposit", value),
  };
}

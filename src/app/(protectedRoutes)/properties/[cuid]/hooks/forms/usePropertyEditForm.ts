import { useAuth } from "@store/index";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { extractChanges } from "@utils/helpers";
import { UseFormReturnType } from "@mantine/form";
import { useMutation } from "@tanstack/react-query";
import { propertyService } from "@services/property";
import { PROPERTY_QUERY_KEYS } from "@utils/constants";
import { useNotification } from "@hooks/useNotification";
import { useOptimisticMedia } from "@hooks/useOptimisticMedia";
import {
  EditPropertyFormValues,
  ClientPropertyResponse,
  PropertyFormValues,
} from "@interfaces/property.interface";

import { usePropertyData } from "../queries/usePropertyData";
import {
  mergeSavedPropertyMedia,
  getPickedPropertyFiles,
} from "../../utils/propertyMedia";

export function usePropertyEditForm({
  propertyForm,
  pid,
}: {
  propertyForm: UseFormReturnType<PropertyFormValues>;
  pid: string;
}) {
  const router = useRouter();
  const { client } = useAuth();
  const { openNotification } = useNotification();
  const [originalValues, setOriginalValues] =
    useState<PropertyFormValues | null>(null);

  const { data: propertyData, isLoading: isDataLoading } = usePropertyData(pid);
  // Seeds every cached detail entry (edit + detail page) with the saved media
  const propertyMedia = useOptimisticMedia<unknown, ClientPropertyResponse>({
    queryKey: PROPERTY_QUERY_KEYS.getPropertyByPid(client?.cuid || "", pid),
    mergeSaved: mergeSavedPropertyMedia,
    invalidateKeys: [["/getProperties", client?.cuid || ""]],
  });

  useEffect(() => {
    if (propertyData) {
      // Normalize date fields to empty strings consistently for both form and original values
      const normalizedFinancialDetails = {
        ...propertyData.property.financialDetails,
        lastAssessmentDate:
          propertyData.property.financialDetails?.lastAssessmentDate || "",
        purchaseDate:
          propertyData.property.financialDetails?.purchaseDate || "",
      };

      // The manager and staff pickers work in user uids, which the staff endpoints take
      const assignedStaffUids =
        propertyData.property.assignedStaff?.map((staff) => staff.uid) || [];
      const managedByUid = propertyData.property.managedByUid || "";

      propertyForm.setValues({
        ...propertyData.property,
        managedBy: managedByUid,
        financialDetails: normalizedFinancialDetails,
        assignedStaff: assignedStaffUids,
        unitInfo: propertyData?.unitInfo,
      });

      setOriginalValues({
        ...propertyData.property,
        managedBy: managedByUid,
        financialDetails: normalizedFinancialDetails,
        assignedStaff: assignedStaffUids,
        unitInfo: propertyData?.unitInfo,
      });
    }
  }, [propertyData]);

  const updatePropertyMutation = useMutation({
    mutationFn: (data: Partial<EditPropertyFormValues>) =>
      propertyService.updateClientProperty(client?.cuid || "", pid, data),
    onError: (error: any) => {
      openNotification(
        "error",
        "Update Failed",
        error?.response?.data?.message ||
          error?.message ||
          "Failed to update property. Please try again."
      );
    },
  });

  const handleUpdateSubmit = async (values: EditPropertyFormValues) => {
    if (!originalValues) {
      console.warn("Original values not available for comparison");
      return;
    }
    try {
      values.cuid = client?.cuid ?? "";
      const changedValues: Partial<EditPropertyFormValues | null> =
        extractChanges(originalValues, values, {
          ignoreKeys: ["cuid", "assignedStaff"],
        });

      // Staff edits (files included) are held for approval: the API returns them in pendingChanges
      let submittedForApproval = false;
      let includesFiles = false;
      if (changedValues) {
        const response = await propertyMedia.upload(
          getPickedPropertyFiles(changedValues),
          () => updatePropertyMutation.mutateAsync(changedValues)
        );
        submittedForApproval = !!response?.data?.pendingChanges;
        includesFiles = !!response?.fileUpload;
      }

      const originalStaff = originalValues.assignedStaff || [];
      const updatedStaff = values.assignedStaff || [];
      const toAssign = updatedStaff.filter(
        (uid: string) => !originalStaff.includes(uid)
      );
      const toUnassign = originalStaff.filter(
        (uid: string) => !updatedStaff.includes(uid)
      );

      if (toAssign.length || toUnassign.length) {
        await Promise.all([
          ...toAssign.map((uid: string) =>
            propertyService.assignStaff(client?.cuid || "", pid, uid)
          ),
          ...toUnassign.map((uid: string) =>
            propertyService.unassignStaff(client?.cuid || "", pid, uid)
          ),
        ]);
      }

      if (submittedForApproval) {
        openNotification(
          "success",
          "Changes Submitted for Approval",
          includesFiles
            ? "Your changes, including the attached files, were submitted for approval. They will appear on the property once approved."
            : "Your changes were submitted for approval. They will appear on the property once approved."
        );
      } else {
        openNotification(
          "success",
          "Property Updated",
          "Property has been successfully updated."
        );
      }
      // The detail cache is already seeded from the response — show the result there
      router.push(`/properties/${client?.cuid}/${pid}`);
    } catch {
      // Error already handled by updatePropertyMutation onError
    }
  };

  return {
    propertyData,
    error: updatePropertyMutation.error,
    isDataLoading,
    hasError: updatePropertyMutation.isError,
    isSuccess: updatePropertyMutation.isSuccess,
    successResponse: updatePropertyMutation.data,
    isSubmitting: updatePropertyMutation.isPending,
    propertyMedia,
    handleUpdate: propertyForm.onSubmit(handleUpdateSubmit),
  };
}

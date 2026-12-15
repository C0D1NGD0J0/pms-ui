import { useAuth } from "@store/index";
import { parseError } from "@utils/index";
import { useTranslations } from "next-intl";
import { PROPERTY_QUERY_KEYS } from "@utils/constants";
import { useCallback, useEffect, useState } from "react";
import { propertyUnitService } from "@services/propertyUnit";
import { useSSENotifications } from "@store/sseNotification.store";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { PropertyFormValues } from "@interfaces/property.interface";
import { UnitsFormValues, UnitFormValues } from "@interfaces/unit.interface";

import { useBaseUnitForm } from "./useBaseUnitForm";

/** The API rejects empty owner contact fields (e.g. "" isn't a valid email), so drop them. */
const withoutBlankOwnerFields = (unit: UnitFormValues): UnitFormValues => {
  if (!unit.unitOwner) return unit;
  const { email, phone, notes } = unit.unitOwner;
  return {
    ...unit,
    unitOwner: {
      name: unit.unitOwner.name.trim(),
      ...(email?.trim() ? { email: email.trim() } : {}),
      ...(phone?.trim() ? { phone: phone.trim() } : {}),
      ...(notes?.trim() ? { notes: notes.trim() } : {}),
    },
  };
};

export function useUnitForm({ property }: { property: PropertyFormValues }) {
  const { client } = useAuth();
  const queryClient = useQueryClient();
  const { notifications } = useSSENotifications();
  // Larger batches are created by a background job; its result arrives as a job-notification
  const [pendingBatchJobId, setPendingBatchJobId] = useState<string | null>(
    null
  );
  const tApproval = useTranslations("properties.units.approval");
  const baseForm = useBaseUnitForm({
    property,
    config: { mode: "hybrid", maxUnits: 20 },
  });

  const {
    currentUnit,
    validateUnit,
    openNotification,
    unitForm,
    createDefaultUnit,
    handleUnitSelect,
    totalUnitsCreated,
    FORM_MAX_UNITS,
  } = baseForm;

  const refreshUnits = useCallback(() => {
    if (!client?.cuid) return;
    queryClient.invalidateQueries({
      queryKey: PROPERTY_QUERY_KEYS.getPropertyUnits(
        property.pid,
        client.cuid,
        {
          pagination: { page: 1, limit: 10, sortBy: "floor", order: "asc" },
        }
      ),
    });
    queryClient.invalidateQueries({
      queryKey: PROPERTY_QUERY_KEYS.getPropertyByPid(client.cuid, property.pid),
    });
  }, [client?.cuid, property.pid, queryClient]);

  // Report the background job's real outcome instead of assuming success when it was queued
  useEffect(() => {
    if (!pendingBatchJobId) return;
    const result = notifications.find((n) => n.id === pendingBatchJobId);
    const stage = result?.metadata?.stage;
    if (stage !== "completed" && stage !== "failed") return;

    setPendingBatchJobId(null);
    refreshUnits();
    const errorCount = Number(result?.metadata?.errorCount ?? 0);
    if (stage === "failed") {
      openNotification(
        "error",
        "Failed to Create Units",
        result?.message || ""
      );
    } else if (errorCount > 0) {
      openNotification(
        "warning",
        "Some Units Were Not Created",
        result?.message || ""
      );
    } else {
      openNotification("success", "Units Created", result?.message || "");
    }
  }, [notifications, pendingBatchJobId, refreshUnits, openNotification]);

  const createMutation = useMutation({
    mutationFn: async (data: {
      units: UnitFormValues[];
      cuid: string;
      pid: string;
    }) => {
      if (!client?.cuid) throw new Error("Client not authenticated");
      const result = await propertyUnitService.createUnits(
        client.cuid,
        property.pid,
        data
      );
      return result;
    },
    onSuccess: (response, variables) => {
      if (!client?.cuid) return;

      const queuedJobId = response?.data?.jobId;
      if (queuedJobId) {
        setPendingBatchJobId(String(queuedJobId));
        openNotification(
          "info",
          "Creating Units",
          `Creating ${variables.units.length} units — we'll let you know when they're ready.`
        );
        unitForm.setFieldValue("units", []);
        return;
      }

      refreshUnits();

      const failedUnits = Object.keys(response?.data?.errors || {});
      if (failedUnits.length > 0) {
        openNotification(
          "warning",
          "Some Units Were Not Created",
          response.data.message
        );
      } else {
        openNotification(
          "success",
          "Units Created",
          `Successfully created ${variables.units.length} units.`
        );
      }

      unitForm.setFieldValue("units", []);
    },
    onError: (error: any) => {
      const { message, fieldErrors } = parseError(error);
      console.error("Error creating units:", error);

      if (Object.keys(fieldErrors).length > 0) {
        Object.entries(fieldErrors).forEach(([field, errors]) => {
          unitForm.setFieldError(field, (errors as any)[0]);
        });
      }

      openNotification("error", "Failed to Create Units", message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: UnitFormValues) => {
      if (!client?.cuid) throw new Error("Client not authenticated");
      if (!data.propertyId) {
        throw new Error("Property ID is required for updating units");
      }
      return await propertyUnitService.updateUnit(
        client.cuid,
        property.pid,
        data
      );
    },
    onSuccess: (response) => {
      if (!client?.cuid) return;

      queryClient.invalidateQueries({
        queryKey: PROPERTY_QUERY_KEYS.getPropertyUnits(
          property.pid,
          client.cuid,
          {
            pagination: {
              page: 1,
              limit: 10,
              sortBy: "floor",
              order: "asc",
            },
          }
        ),
      });

      // Staff edits to rent, type, status or layout wait for a manager's approval
      if (response?.data?.data?.approvalStatus === "pending") {
        openNotification(
          "info",
          tApproval("changesSubmitted"),
          tApproval("changesSubmittedDesc", {
            number: currentUnit?.unitNumber ?? "",
          })
        );
        return;
      }

      openNotification(
        "success",
        "Unit Updated",
        `Successfully updated unit ${currentUnit?.unitNumber}, on floor ${currentUnit?.floor}.`
      );
    },
    onError: (error: any) => {
      const { message, fieldErrors } = parseError(error);
      console.error("Error updating unit:", error);

      if (Object.keys(fieldErrors).length > 0) {
        Object.entries(fieldErrors).forEach(([field, errors]) => {
          unitForm.setFieldError(field, (errors as any)[0]);
        });
      }

      openNotification("error", "Failed to Update Unit", message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (puid: string) => {
      if (!client?.cuid) throw new Error("Client not authenticated");
      return await propertyUnitService.deleteUnit(
        client.cuid,
        property.pid,
        puid
      );
    },
    onSuccess: (_, puid) => {
      if (!client?.cuid) return;

      queryClient.invalidateQueries({
        queryKey: PROPERTY_QUERY_KEYS.getPropertyUnits(
          property.pid,
          client.cuid,
          {
            pagination: {
              page: 1,
              limit: 10,
              sortBy: "floor",
              order: "asc",
            },
          }
        ),
      });
      queryClient.invalidateQueries({
        queryKey: PROPERTY_QUERY_KEYS.getPropertyByPid(
          client.cuid,
          property.pid
        ),
      });

      const updatedUnits = unitForm.values.units.filter(
        (unit) => unit.puid !== puid
      );
      unitForm.setFieldValue("units", updatedUnits);
      if (currentUnit?.puid === puid) {
        if (updatedUnits.length > 0) {
          baseForm.handleUnitSelect(updatedUnits[updatedUnits.length - 1]);
        } else {
          baseForm.setCurrentUnit(null);
        }
      }

      openNotification(
        "success",
        "Unit Deleted",
        "Unit has been permanently deleted."
      );
    },
    onError: (error: any) => {
      const { message } = parseError(error);
      console.error("Error deleting unit:", error);
      openNotification("error", "Failed to Delete Unit", message);
    },
  });

  const isEditMode = !!(currentUnit?.propertyId && currentUnit?.id);
  const isSubmitting = isEditMode
    ? updateMutation.isPending
    : createMutation.isPending;
  const isDeleting = deleteMutation.isPending;

  const handleDeleteUnit = useCallback(
    (unit: UnitFormValues) => {
      if (!unit.id || !unit.propertyId || !unit.puid) {
        openNotification(
          "error",
          "Cannot Delete Unit",
          "Only saved units can be deleted permanently."
        );
        return;
      }

      deleteMutation.mutate(unit.puid);
    },
    [deleteMutation, openNotification]
  );

  const handleAddAnotherUnit = useCallback(() => {
    if (totalUnitsCreated >= FORM_MAX_UNITS) {
      openNotification(
        "error",
        "Form Unit Limit Exceeded",
        `Cannot add more units. Form is limited to ${FORM_MAX_UNITS} units. For larger batches, please use CSV upload.`
      );
      return;
    }

    const newUnit = createDefaultUnit();
    unitForm.setFieldValue("units", [...unitForm.values.units, newUnit]);
    handleUnitSelect(newUnit);
    baseForm.validateCurrentUnitAndSetErrors();
  }, [
    totalUnitsCreated,
    FORM_MAX_UNITS,
    openNotification,
    createDefaultUnit,
    unitForm,
    handleUnitSelect,
    baseForm,
  ]);

  const handleUpdateUnit = (unit: UnitFormValues) => {
    if (!unit.propertyId) {
      openNotification(
        "error",
        "Property ID Missing",
        "Cannot update unit without a valid property ID."
      );
      return;
    }

    const validation = baseForm.showUnitErrors(unit);
    if (!validation.isValid) {
      openNotification(
        "error",
        "Validation Error",
        "Some fields need fixing — they're highlighted on the form."
      );
      return;
    }

    updateMutation.mutate(unit);
  };

  const handleSubmit = (values: UnitsFormValues) => {
    if (isEditMode) {
      if (!currentUnit) {
        openNotification(
          "error",
          "No Unit Selected",
          "Please select a unit to update."
        );
        return;
      }
      handleUpdateUnit(currentUnit);
    } else {
      const formData = values || unitForm.values;
      const newUnits = formData.units.filter((unit) => {
        if (!unit.propertyId && !unit.id) {
          return true;
        }
      });
      const invalidUnits = formData.units.filter(
        (unit) => !validateUnit(unit).isValid
      );

      if (invalidUnits.length > 0) {
        // Open the first unit that needs fixing, with its fields highlighted
        handleUnitSelect(invalidUnits[0]);
        openNotification(
          "error",
          "Validation Failed",
          `${invalidUnits.length} unit(s) need fixing — the highlighted fields on unit ${invalidUnits[0].unitNumber || "(no number)"} show what's wrong.`
        );
        return;
      }

      createMutation.mutate({
        units: newUnits.map(withoutBlankOwnerFields),
        cuid: values.cuid,
        pid: values.pid,
      });
    }
  };

  return {
    ...baseForm,
    refreshUnits,
    isEditMode,
    isSubmitting,
    isDeleting,
    handleDeleteUnit,
    handleAddAnotherUnit,
    handleSubmit: isEditMode ? handleSubmit : unitForm.onSubmit(handleSubmit),
  };
}

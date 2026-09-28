import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { extractChanges } from "@utils/helpers";
import { Button } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";
import { useEntitlements } from "@src/hooks/contexts";
import { Modal } from "@components/FormElements/Modal";
import { PropertyFormValues } from "@interfaces/property.interface";
import { UnitsFormValues, UnitFormValues } from "@interfaces/unit.interface";

import { useUnitForm } from "./hook";
import {
  UnitFinancialInfo,
  UnitNavigation,
  UnitBasicInfo,
  UnitUtilities,
  UnitActions,
} from "./view";

interface Props {
  property: PropertyFormValues;
}

export function UnitsTab({ property }: Props) {
  const t = useTranslations("properties");
  const tc = useTranslations("common.actions");
  const { canCreate, showUpgradeModal } = useEntitlements();
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [unitToDelete, setUnitToDelete] = useState<UnitFormValues | null>(null);
  const [navigationTarget, setNavigationTarget] =
    useState<UnitFormValues | null>(null);

  const {
    unitForm,
    isVisible,
    formConfig,
    customPrefix,
    isSubmitting,
    isDeleting,
    canAddUnit,
    currentUnit,
    validateUnit,
    handleSubmit,
    handleOnChange,
    handleCopyUnit,
    unitNumberingScheme,
    setUnitNumberingScheme,
    handleUnitSelect,
    handleRemoveUnit,
    handleDeleteUnit,
    handleLoadMore,
    hasNextPage,
    isFetchingNextPage,
    allUnits,
    handleAddAnotherUnit,
    isEditMode,
    totalUnitsCreated,
    newUnits,
    hasUnsavedChanges,
    propertyManagers,
  } = useUnitForm({ property });
  const canAddMoreUnits = property.unitInfo?.canAddUnit || canAddUnit;

  // Lock structural identity fields when the unit is in edit mode and has an active lease.
  // The backend enforces this for historical leases too — the frontend fast-path covers active leases.
  const isStructuralFieldLocked =
    isEditMode && !!(currentUnit as any)?.currentLease;
  const pendingUnits = newUnits.filter(
    (unit) => !unit.id || !unit.propertyId
  ).length;

  const handleProtectedUnitSelect = (targetUnit: UnitFormValues) => {
    if (hasUnsavedChanges) {
      setNavigationTarget(targetUnit);
      setShowUnsavedModal(true);
    } else {
      handleUnitSelect(targetUnit);
    }
  };

  const checkUnitHasUnsavedChanges = (unit: UnitFormValues): boolean => {
    if (currentUnit?.puid === unit.puid) {
      return hasUnsavedChanges;
    }

    const originalSavedUnit = allUnits.find(
      (u) => u.puid === unit.puid && u.propertyId && u.id
    );
    const formUnit = newUnits.find((formUnit) => formUnit.puid === unit.puid);

    if (!originalSavedUnit || !formUnit) return false;
    const changes = extractChanges(originalSavedUnit, formUnit);
    return changes !== null;
  };

  const handleSaveAndSwitch = async () => {
    try {
      if (isEditMode) {
        // in edit mode, handleSubmit expects UnitsFormValues
        (handleSubmit as (values: UnitsFormValues) => void)(unitForm.values);
      } else {
        // in create mode, handleSubmit is wrapped with onSubmit and expects no args
        (handleSubmit as () => void)();
      }
    } catch (error) {
      console.error("Error saving unit:", error);
      return;
    }

    setShowUnsavedModal(false);
    if (navigationTarget) {
      handleUnitSelect(navigationTarget);
      setNavigationTarget(null);
    }
  };

  const handleDiscardAndSwitch = () => {
    setShowUnsavedModal(false);
    if (navigationTarget) {
      handleUnitSelect(navigationTarget);
      setNavigationTarget(null);
    }
  };

  const handleCancelNavigation = () => {
    setShowUnsavedModal(false);
    setNavigationTarget(null);
  };

  const handleDeleteRequest = (unit: UnitFormValues) => {
    if (unit.id && unit.propertyId) {
      setUnitToDelete(unit);
      setShowDeleteModal(true);
    } else if (unit.puid) {
      handleRemoveUnit(unit.puid);
    }
  };

  const handleConfirmDelete = () => {
    if (unitToDelete) {
      handleDeleteUnit(unitToDelete);
      setShowDeleteModal(false);
      setUnitToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
    setUnitToDelete(null);
  };

  const handleAddUnit = () => {
    if (!canCreate("unit")) {
      showUpgradeModal(
        "You've reached your unit limit. Upgrade your plan to add more units."
      );
      return;
    }
    handleAddAnotherUnit();
  };

  if (!currentUnit && allUnits.length) {
    return (
      <UnitNavigation
        units={allUnits}
        currentUnit={null}
        hasNextPage={hasNextPage}
        onLoadMore={handleLoadMore}
        validateUnit={validateUnit}
        canAddUnit={canAddMoreUnits}
        addNewUnit={handleAddUnit}
        isLoadingMore={isFetchingNextPage}
        setCurrentUnit={handleProtectedUnitSelect}
        hasUnsavedChanges={checkUnitHasUnsavedChanges}
      />
    );
  }

  if (!currentUnit) {
    return (
      <EmptyState
        icon={{ name: "bx-buildings", variant: "boxicon" }}
        title={t("units.noUnits")}
        description={t("units.noUnitsDesc")}
        action={
          <Button
            type="button"
            label={t("units.addUnit")}
            disabled={!canAddMoreUnits}
            className="btn btn-primary"
            onClick={handleAddUnit}
          />
        }
      />
    );
  }

  if (isDeleting || isSubmitting) {
    return (
      <Loading
        description={isDeleting ? `${tc("delete")}...` : `${tc("save")}...`}
      />
    );
  }

  return (
    <div className="form-section">
      {process.env.NODE_ENV === "development" && (
        <div className="units-tab__debug">
          Mode: {isEditMode ? "Edit" : "Create"} | Unit:{" "}
          {currentUnit.unitNumber} | ID:{" "}
          {currentUnit?.puid ? currentUnit.puid : "No ID"} | Units:{" "}
          {totalUnitsCreated} ({pendingUnits} pending)
        </div>
      )}

      <UnitNavigation
        units={allUnits}
        hasNextPage={hasNextPage}
        currentUnit={currentUnit}
        validateUnit={validateUnit}
        onLoadMore={handleLoadMore}
        canAddUnit={canAddMoreUnits}
        addNewUnit={handleAddUnit}
        isLoadingMore={isFetchingNextPage}
        setCurrentUnit={handleProtectedUnitSelect}
        hasUnsavedChanges={checkUnitHasUnsavedChanges}
      />

      <Modal isOpen={showUnsavedModal} onClose={handleCancelNavigation}>
        <div className="units-modal__body">
          <h3 className="units-modal__title">Unsaved Changes</h3>
          <p className="units-modal__text">
            You have unsaved changes to unit {currentUnit?.unitNumber}. What
            would you like to do?
          </p>
          <div className="units-modal__actions">
            <Button
              label={tc("cancel")}
              onClick={handleCancelNavigation}
              className="btn btn-outline"
            />
            <Button
              label="Discard Changes"
              onClick={handleDiscardAndSwitch}
              className="btn btn-secondary"
            />
            <Button
              label="Save & Switch"
              onClick={handleSaveAndSwitch}
              className="btn btn-primary"
              disabled={!unitForm.isValid}
            />
          </div>
        </div>
      </Modal>

      <Modal isOpen={showDeleteModal} onClose={handleCancelDelete}>
        <div className="units-modal__body">
          <h3 className="units-modal__title units-modal__title--danger">
            {tc("delete")} {t("units.title")}
          </h3>
          <p className="units-modal__text">
            Are you sure you want to permanently delete unit{" "}
            <strong>{unitToDelete?.unitNumber}</strong>?
          </p>
          <div className="units-modal__unit-details">
            <div>
              {t("units.unitType")}: {unitToDelete?.unitType}
            </div>
            <div>
              {t("form.floors")}: {unitToDelete?.floor}
            </div>
            <div>
              {t("units.status")}: {unitToDelete?.status}
            </div>
          </div>
          <p className="units-modal__warning-text">
            <strong>This action cannot be undone.</strong>
          </p>
          <div className="units-modal__actions">
            <Button
              label={tc("cancel")}
              onClick={handleCancelDelete}
              className="btn btn-outline"
              disabled={isDeleting}
            />
            <Button
              label={isDeleting ? `${tc("delete")}...` : tc("delete")}
              onClick={handleConfirmDelete}
              className="btn btn-danger"
              disabled={isDeleting}
            />
          </div>
        </div>
      </Modal>

      <div className="form-header">
        <div className="form-actions">
          <UnitActions
            currentUnit={currentUnit}
            onCopyUnit={handleCopyUnit}
            canAddUnit={canAddMoreUnits}
            onRemoveUnit={handleDeleteRequest}
            unitNumberingScheme={unitNumberingScheme}
            onNumberingSchemeChange={setUnitNumberingScheme}
            prefixOptions={
              formConfig?.prefixOptions?.map((option) => ({
                ...option,
                example: option.example || "",
              })) || []
            }
          />
        </div>
      </div>

      <div className="unit-editor">
        <div className="form-content">
          <UnitBasicInfo
            unit={currentUnit}
            errors={unitForm.errors}
            isFieldVisible={isVisible}
            customPrefix={customPrefix}
            isTouched={unitForm.isTouched}
            onFieldChange={handleOnChange}
            unitTypeOptions={formConfig?.unitTypes || []}
            unitStatusOptions={formConfig?.unitStatus || []}
            propertyManagers={propertyManagers}
            isStructuralFieldLocked={isStructuralFieldLocked}
          />
        </div>

        <div className="form-content">
          <UnitFinancialInfo
            unit={currentUnit}
            errors={unitForm.errors}
            isTouched={unitForm.isTouched}
            onFieldChange={handleOnChange}
            currencyOptions={formConfig?.currencies || []}
          />
        </div>

        <div className="form-content">
          <UnitUtilities
            unit={currentUnit}
            errors={unitForm.errors}
            isTouched={unitForm.isTouched}
            onFieldChange={handleOnChange}
            amenitiesOptions={formConfig?.unitAmenities || []}
            utilitiesOptions={formConfig?.unitUtilities || []}
          />
        </div>
      </div>

      <div className="flex-row flex-grow">
        <Button
          label={tc("cancel")}
          disabled={isSubmitting}
          className="btn btn-outline btn-grow"
          onClick={() => currentUnit.puid && handleRemoveUnit(currentUnit.puid)}
        />
        <Button
          form="units-form"
          onClick={() => {
            if (isEditMode) {
              (handleSubmit as (values: UnitsFormValues) => void)(
                unitForm.values
              );
            } else {
              (handleSubmit as () => void)();
            }
          }}
          className="btn btn-primary btn-grow"
          disabled={!unitForm.isValid || isSubmitting}
          label={isEditMode ? t("units.editUnit") : tc("save")}
        />
      </div>
    </div>
  );
}

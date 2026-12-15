import { useAuth } from "@store/index";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { extractChanges } from "@utils/helpers";
import React, { useState, useMemo } from "react";
import { Button } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";
import { useEntitlements } from "@src/hooks/contexts";
import { Modal } from "@components/FormElements/Modal";
import { CsvUploadModal } from "@components/CsvUploadModal";
import { FormIssuesSummary } from "@components/FormIssuesSummary";
import { PropertyFormValues } from "@interfaces/property.interface";
import { UnitsFormValues, UnitFormValues } from "@interfaces/unit.interface";

import { useUnitForm } from "./hook";
import { getUnitCsvUploadConfig } from "./utils/unitCsvUploadConfig";
import {
  isUnitPendingApproval,
  UnitFinancialInfo,
  UnitOwnerDetails,
  getUnitStatus,
  UnitBasicInfo,
  UnitUtilities,
  isDraftUnit,
  UnitEditor,
  UnitsList,
} from "./view";

interface Props {
  property: PropertyFormValues;
  // The CSV import is opened from the page header
  isCsvImportOpen?: boolean;
  onCsvImportClose?: () => void;
}

export function UnitsTab({
  property,
  isCsvImportOpen = false,
  onCsvImportClose,
}: Props) {
  const t = useTranslations("properties");
  const tc = useTranslations("common.actions");
  const tCsv = useTranslations("properties.units.csvUpload");
  const { client } = useAuth();
  const { canCreate, showUpgradeModal } = useEntitlements();
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  // Set while the unsaved-changes prompt is asking about closing the editor, not switching units
  const [isClosingEditor, setIsClosingEditor] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [unitToDelete, setUnitToDelete] = useState<UnitFormValues | null>(null);
  const [navigationTarget, setNavigationTarget] =
    useState<UnitFormValues | null>(null);

  const {
    unitForm,
    setCurrentUnit,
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
    handleUnitChange,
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
    newUnits,
    hasUnsavedChanges,
    propertyManagers,
    refreshUnits,
    unitCount,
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

  const saveCurrentUnits = () => {
    if (isEditMode) {
      // in edit mode, handleSubmit expects UnitsFormValues
      (handleSubmit as (values: UnitsFormValues) => void)(unitForm.values);
    } else {
      // in create mode, handleSubmit is wrapped with onSubmit and saves every draft
      (handleSubmit as () => void)();
    }
  };

  const handleSaveAndSwitch = async () => {
    try {
      saveCurrentUnits();
    } catch (error) {
      console.error("Error saving unit:", error);
      return;
    }

    setShowUnsavedModal(false);
    continueNavigation();
  };

  const handleDiscardAndSwitch = () => {
    setShowUnsavedModal(false);
    continueNavigation();
  };

  const handleCancelNavigation = () => {
    setShowUnsavedModal(false);
    setNavigationTarget(null);
    setIsClosingEditor(false);
  };

  // Closing shows the "select a unit" prompt; clicking a unit in the list opens it again
  const closeEditor = () => {
    setCurrentUnit(null);
    unitForm.clearErrors();
  };

  const continueNavigation = () => {
    if (isClosingEditor) {
      setIsClosingEditor(false);
      closeEditor();
    } else if (navigationTarget) {
      handleUnitSelect(navigationTarget);
      setNavigationTarget(null);
    }
  };

  const handleCloseEditor = () => {
    if (hasUnsavedChanges) {
      setIsClosingEditor(true);
      setShowUnsavedModal(true);
    } else {
      closeEditor();
    }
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

  // Stable config keeps the modal's job-completion callback memoized across renders
  const csvUploadConfig = useMemo(
    () =>
      getUnitCsvUploadConfig(
        client?.cuid || "",
        property.pid,
        tCsv,
        ({ action, stage }) => {
          if (action === "import" && stage === "completed") refreshUnits();
        }
      ),
    [client?.cuid, property.pid, tCsv, refreshUnits]
  );

  const csvUploadModal = (
    <CsvUploadModal
      isOpen={isCsvImportOpen}
      onClose={() => onCsvImportClose?.()}
      config={csvUploadConfig}
    />
  );

  if (!currentUnit && !allUnits.length) {
    return (
      <>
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
        {csvUploadModal}
      </>
    );
  }

  if (isDeleting || isSubmitting) {
    return (
      <Loading
        description={isDeleting ? `${tc("delete")}...` : `${tc("save")}...`}
      />
    );
  }

  const numberingOptions =
    formConfig?.prefixOptions?.map(({ value, label }) => ({ value, label })) ||
    [];

  // "Save & Switch" saves the current unit, so it needs the same check Save runs
  // (unitForm has no validate option, so unitForm.isValid() can't tell)
  const currentUnitValidation = currentUnit
    ? validateUnit(currentUnit)
    : { isValid: true, errors: [] as string[] };
  const currentUnitIssues = currentUnitValidation.errors
    .slice(0, 3)
    .map((error) => ({
      sectionId: null,
      label: currentUnit?.unitNumber
        ? `Unit ${currentUnit.unitNumber}`
        : "This unit",
      // validateUnit reports "path: message"
      message: error.includes(": ")
        ? error.split(": ").slice(1).join(": ")
        : error,
    }));

  const currentUnitIndex = currentUnit
    ? allUnits.findIndex((unit) => unit.puid === currentUnit.puid)
    : -1;
  const editorTitle = currentUnit?.unitNumber
    ? t("units.unitHeading", { number: currentUnit.unitNumber })
    : t("units.unitFallback", { index: currentUnitIndex + 1 });

  return (
    <div className="units-workspace">
      <div className="units-workspace__grid">
        <UnitsList
          units={allUnits}
          totalCount={unitCount}
          currentUnit={currentUnit}
          onSelect={handleProtectedUnitSelect}
          validateUnit={validateUnit}
          hasUnsavedChanges={checkUnitHasUnsavedChanges}
          canAddUnit={canAddMoreUnits}
          onAddUnit={handleAddUnit}
          hasNextPage={hasNextPage}
          isLoadingMore={isFetchingNextPage}
          onLoadMore={handleLoadMore}
          numberingScheme={unitNumberingScheme}
          onNumberingSchemeChange={setUnitNumberingScheme}
          numberingOptions={numberingOptions}
          unitTypeOptions={formConfig?.unitTypes || []}
        />

        {currentUnit ? (
          <UnitEditor
            title={editorTitle}
            status={getUnitStatus({
              isValid: validateUnit(currentUnit).isValid,
              isDraft: isDraftUnit(currentUnit),
              hasChanges: hasUnsavedChanges,
            })}
            isPendingApproval={isUnitPendingApproval(currentUnit)}
            isDraft={isDraftUnit(currentUnit)}
            canDuplicate={canAddMoreUnits}
            onDuplicate={handleCopyUnit}
            onDelete={() => handleDeleteRequest(currentUnit)}
            onClose={handleCloseEditor}
            onDiscardDraft={() =>
              currentUnit.puid && handleRemoveUnit(currentUnit.puid)
            }
            onSave={saveCurrentUnits}
            saveLabel={
              isEditMode
                ? t("units.saveChanges")
                : t("units.saveNew", { count: pendingUnits })
            }
            // Validation errors are surfaced by handleSubmit, so Save stays clickable
            saveDisabled={isSubmitting}
          >
            <section className="units-editor__section">
              <h5 className="units-editor__section-title">
                {t("units.sectionDetails")}
              </h5>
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
            </section>

            <section className="units-editor__section">
              <h5 className="units-editor__section-title">
                {t("units.sectionFees")}
              </h5>
              <UnitFinancialInfo
                unit={currentUnit}
                errors={unitForm.errors}
                isTouched={unitForm.isTouched}
                onFieldChange={handleOnChange}
                currencyOptions={formConfig?.currencies || []}
              />
            </section>

            {/* New units only: an existing unit's owner is managed on its Owner & Billing tab */}
            {!currentUnit.puid && (
              <section className="units-editor__section">
                <h5 className="units-editor__section-title">
                  {t("units.sectionOwner")}
                </h5>
                <UnitOwnerDetails
                  unit={currentUnit}
                  errors={unitForm.errors}
                  isTouched={unitForm.isTouched}
                  onFieldChange={handleOnChange}
                  onOwnedExternallyChange={(ownedExternally) =>
                    handleUnitChange({
                      ...currentUnit,
                      unitOwner: ownedExternally
                        ? { name: "", email: "", phone: "" }
                        : undefined,
                    })
                  }
                />
              </section>
            )}

            <section className="units-editor__section">
              <UnitUtilities
                unit={currentUnit}
                errors={unitForm.errors}
                isTouched={unitForm.isTouched}
                onFieldChange={handleOnChange}
                amenitiesOptions={formConfig?.unitAmenities || []}
                utilitiesOptions={formConfig?.unitUtilities || []}
              />
            </section>
          </UnitEditor>
        ) : (
          <div className="units-workspace__prompt">
            <EmptyState
              type="info"
              title={t("units.selectPromptTitle")}
              description={t("units.selectPromptDesc")}
            />
          </div>
        )}
      </div>

      <Modal isOpen={showUnsavedModal} onClose={handleCancelNavigation}>
        <div className="units-modal__body">
          <h3 className="units-modal__title">Unsaved Changes</h3>
          <p className="units-modal__text">
            You have unsaved changes to unit {currentUnit?.unitNumber}. What
            would you like to do?
          </p>
          <FormIssuesSummary
            inline
            issues={currentUnitIssues}
            action="save this unit"
          />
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
              disabled={!currentUnitValidation.isValid}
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

      {csvUploadModal}
    </div>
  );
}

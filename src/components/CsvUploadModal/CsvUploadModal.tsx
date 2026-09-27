"use client";
import { Icon } from "@components/Icon";
import React, { useEffect, useState } from "react";
import { Modal } from "@components/FormElements/Modal";
import { useNotification } from "@hooks/useNotification";
import { FileInput, Button } from "@components/FormElements";
import { useSSENotifications } from "@store/sseNotification.store";
import { ImportableCsvField, CsvUploadConfig } from "@interfaces/csv.interface";

import { MappingStep } from "./MappingStep";
import { CsvJobResult, ResultsStep } from "./ResultsStep";
import { PlatformSelectStep } from "./PlatformSelectStep";
import {
  getUnmappedRequiredFields,
  buildInitialMapping,
} from "./matchHeaderToField";

interface CsvUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: CsvUploadConfig;
}

type WizardStep = "upload" | "platform" | "mapping" | "results";

const STEP_ORDER: WizardStep[] = ["upload", "platform", "mapping", "results"];
const STEP_LABELS: Record<WizardStep, string> = {
  upload: "File",
  platform: "Source",
  mapping: "Mapping",
  results: "Results",
};

export function CsvUploadModal({
  isOpen,
  onClose,
  config,
}: CsvUploadModalProps) {
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const { message, confirm } = useNotification();

  const wizardEnabled = !!config.enableColumnMapping;

  // Wizard-only state — unused entirely when wizardEnabled is false.
  const [wizardStep, setWizardStep] = useState<WizardStep>("upload");
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [previewValues, setPreviewValues] = useState<Record<string, string>>(
    {}
  );
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [importFields, setImportFields] = useState<ImportableCsvField[]>([]);
  const [isLoadingFields, setIsLoadingFields] = useState(false);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>(
    {}
  );
  const [activeProcessId, setActiveProcessId] = useState<string | null>(null);
  const [jobResult, setJobResult] = useState<CsvJobResult | null>(null);

  const { notifications } = useSSENotifications();

  useEffect(() => {
    if (!activeProcessId) return;
    const match = notifications.find((n) => n.id === activeProcessId);
    if (!match) return;

    const meta: any = match.metadata || {};
    if (meta.stage === "completed" || meta.stage === "failed") {
      setJobResult({
        stage: meta.stage,
        message: match.message,
        totalRows: meta.totalRows ?? meta.totalItems,
        validCount: meta.validCount,
        createdCount: meta.createdCount,
        errorCount: meta.errorCount,
        errors: meta.errors,
      });
      setActiveProcessId(null);
    }
  }, [notifications, activeProcessId]);

  const resetWizardState = () => {
    setWizardStep("upload");
    setCsvHeaders([]);
    setPreviewValues({});
    setSelectedPlatform(null);
    setImportFields([]);
    setColumnMapping({});
    setActiveProcessId(null);
    setJobResult(null);
  };

  const handleFileChange = (file: File | null) => {
    setCsvFile(file);
    if (!wizardEnabled || !file) return;

    import("papaparse").then(({ default: Papa }) => {
      Papa.parse(file, {
        header: true,
        preview: 1,
        skipEmptyLines: true,
        complete: (results) => {
          const headers = (results.meta.fields || []).filter(Boolean);
          setCsvHeaders(headers);
          setPreviewValues((results.data[0] as Record<string, string>) || {});
        },
      });
    });
  };

  const handleClose = () => {
    setCsvFile(null);
    resetWizardState();
    onClose();
  };

  const handleGoToPlatformStep = () => {
    setWizardStep("platform");
  };

  const handleSelectPlatform = async (platformId: string) => {
    setSelectedPlatform(platformId);
    if (!config.getImportFields) return;

    setIsLoadingFields(true);
    try {
      const { fields, presetMapping } = await config.getImportFields(
        platformId === "other" ? undefined : platformId
      );
      setImportFields(fields);
      setColumnMapping(buildInitialMapping(csvHeaders, fields, presetMapping));
      setWizardStep("mapping");
    } catch (error) {
      console.error("Error fetching import fields:", error);
      message.error("Couldn't load the field list. Please try again.");
    } finally {
      setIsLoadingFields(false);
    }
  };

  const handleMappingChange = (header: string, fieldKey: string) => {
    setColumnMapping((prev) => ({ ...prev, [header]: fieldKey }));
  };

  const unmappedRequired = getUnmappedRequiredFields(
    importFields,
    columnMapping
  );

  const runWithMapping = async (
    action: "validate" | "import",
    setLoading: (v: boolean) => void
  ) => {
    if (!csvFile) return;
    setLoading(true);
    setWizardStep("results");
    setJobResult({ stage: "pending" });

    try {
      const serviceCall =
        action === "validate"
          ? config.serviceMethods.validateCsv
          : config.serviceMethods.importCsv;
      const resp: any = await serviceCall(csvFile, columnMapping);
      const processId = resp?.data?.processId;
      if (processId) {
        setActiveProcessId(processId);
      } else {
        setJobResult({
          stage: "completed",
          message:
            resp?.message || "Started — check notifications for results.",
        });
      }
    } catch (error) {
      const errorMessage =
        (error as any)?.response?.data?.message ||
        (error as Error).message ||
        `Failed to start CSV ${action}`;
      setJobResult({ stage: "failed", message: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const handleValidateWithMapping = () =>
    runWithMapping("validate", setIsValidating);

  const handleImportWithMapping = () => {
    confirm({
      title: "Import without validation?",
      message:
        "Skipping validation means invalid records will be reported as errors after import. Validation is recommended for large files.",
      type: "warning",
      confirmText: "Yes, Import Now",
      cancelText: "Cancel",
      onConfirm: () => runWithMapping("import", setIsImporting),
    });
  };

  // ── Legacy (non-wizard) flow — unchanged behavior for configs that don't opt in ──

  const handleValidate = async () => {
    if (!csvFile) return;

    setIsValidating(true);
    try {
      await config.serviceMethods.validateCsv(csvFile);

      message.info(
        "Validating CSV... Check notifications for results when complete."
      );

      handleClose();
    } catch (error) {
      const errorMessage =
        (error as any)?.response?.data?.message ||
        (error as Error).message ||
        "Failed to start CSV validation";
      message.error(errorMessage);
    } finally {
      setIsValidating(false);
    }
  };

  const handleDirectImport = async () => {
    if (!csvFile) return;

    confirm({
      title: "Import without validation?",
      message:
        "Skipping validation means invalid records will be reported as errors after import. Validation is recommended for large files.",
      type: "warning",
      confirmText: "Yes, Import Now",
      cancelText: "Cancel",
      onConfirm: async () => {
        setIsImporting(true);
        try {
          await config.serviceMethods.importCsv(csvFile);

          message.info(
            "Importing CSV... Check notifications for results when complete."
          );

          handleClose();
        } catch (error) {
          const errorMessage =
            (error as any)?.response?.data?.message ||
            (error as Error).message ||
            "Failed to start CSV import";
          message.error(errorMessage);
        } finally {
          setIsImporting(false);
        }
      },
    });
  };

  if (!wizardEnabled) {
    return (
      <Modal isOpen={isOpen} onClose={handleClose} size="large">
        <Modal.Header title={config.title} onClose={handleClose} />

        <Modal.Content>
          <p className="modal-description">{config.description}</p>

          <div className="csv-uploader">
            <FileInput
              accept=".csv"
              onChange={(file) =>
                handleFileChange(Array.isArray(file) ? file[0] : file)
              }
              instructionText="Please use our CSV template to ensure proper formatting"
            />
          </div>

          <div className="csv-template">
            <p>
              <Icon name="bx-download" />
              <a href={config.templateUrl} download>
                {config.templateName}
              </a>
            </p>
          </div>
        </Modal.Content>

        <Modal.Footer>
          <Button
            label="Cancel"
            onClick={handleClose}
            className="btn-default"
          />
          <Button
            label={isValidating ? "Validating..." : "Validate First"}
            onClick={handleValidate}
            disabled={!csvFile || isValidating || isImporting}
            className="btn-outline"
          />
          <Button
            label={isImporting ? "Importing..." : "Import Directly"}
            onClick={handleDirectImport}
            disabled={!csvFile || isValidating || isImporting}
            className="btn-primary"
          />
        </Modal.Footer>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="large">
      <Modal.Header title={config.title} onClose={handleClose} />

      <Modal.Content>
        <div className="csv-wizard-steps" aria-label="Import progress">
          {STEP_ORDER.map((step, idx) => {
            const currentIdx = STEP_ORDER.indexOf(wizardStep);
            const state =
              idx < currentIdx
                ? "done"
                : idx === currentIdx
                  ? "active"
                  : "upcoming";
            return (
              <div
                key={step}
                className={`csv-wizard-steps__item csv-wizard-steps__item--${state}`}
              >
                <span className="csv-wizard-steps__dot">
                  {state === "done" ? <Icon name="bx-check" /> : idx + 1}
                </span>
                <span className="csv-wizard-steps__label">
                  {STEP_LABELS[step]}
                </span>
              </div>
            );
          })}
        </div>

        {wizardStep === "upload" && (
          <>
            <p className="modal-description">{config.description}</p>
            <div className="csv-uploader">
              <FileInput
                accept=".csv"
                onChange={(file) =>
                  handleFileChange(Array.isArray(file) ? file[0] : file)
                }
                instructionText="Please use our CSV template to ensure proper formatting"
              />
            </div>
            <div className="csv-template">
              <p>
                <Icon name="bx-download" />
                <a href={config.templateUrl} download>
                  {config.templateName}
                </a>
              </p>
            </div>
          </>
        )}

        {wizardStep === "platform" && (
          <PlatformSelectStep
            platforms={config.sourcePlatforms}
            selected={selectedPlatform}
            onSelect={handleSelectPlatform}
          />
        )}

        {wizardStep === "mapping" && (
          <MappingStep
            headers={csvHeaders}
            previewValues={previewValues}
            fields={importFields}
            columnMapping={columnMapping}
            onChange={handleMappingChange}
            unmappedRequired={unmappedRequired}
          />
        )}

        {wizardStep === "results" && jobResult && (
          <ResultsStep result={jobResult} />
        )}
      </Modal.Content>

      <Modal.Footer>
        {wizardStep === "upload" && (
          <>
            <Button
              label="Cancel"
              onClick={handleClose}
              className="btn-default"
            />
            <Button
              label="Next"
              onClick={handleGoToPlatformStep}
              disabled={!csvFile || csvHeaders.length === 0}
              className="btn-primary"
            />
          </>
        )}

        {wizardStep === "platform" && (
          <>
            <Button
              label="Back"
              onClick={() => setWizardStep("upload")}
              className="btn-default"
            />
            {isLoadingFields && (
              <span className="csv-wizard-loading">Loading fields...</span>
            )}
          </>
        )}

        {wizardStep === "mapping" && (
          <>
            <Button
              label="Back"
              onClick={() => setWizardStep("platform")}
              className="btn-default"
            />
            <Button
              label={isValidating ? "Validating..." : "Validate First"}
              onClick={handleValidateWithMapping}
              disabled={
                unmappedRequired.length > 0 || isValidating || isImporting
              }
              className="btn-outline"
            />
            <Button
              label={isImporting ? "Importing..." : "Import Directly"}
              onClick={handleImportWithMapping}
              disabled={
                unmappedRequired.length > 0 || isValidating || isImporting
              }
              className="btn-primary"
            />
          </>
        )}

        {wizardStep === "results" && (
          <Button label="Close" onClick={handleClose} className="btn-primary" />
        )}
      </Modal.Footer>
    </Modal>
  );
}

"use client";
import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Modal } from "@components/FormElements/Modal";
import { useQueryClient } from "@tanstack/react-query";
import { useNotification } from "@hooks/useNotification";
import { PROFILE_COMPLETION_KEYS } from "@utils/constants";
import { FileInput, Button } from "@components/FormElements";
import { useSSENotifications } from "@store/sseNotification.store";
import React, {
  useCallback,
  useEffect,
  useState,
  useMemo,
  useRef,
} from "react";
import {
  CsvSourcePlatformOption,
  ImportableCsvField,
  CsvResultCounts,
  CsvUploadConfig,
} from "@interfaces/csv.interface";

import { MappingStep } from "./MappingStep";
import { CsvJobResult, ResultsStep } from "./ResultsStep";
import { PlatformSelectStep } from "./PlatformSelectStep";
import {
  getUnmappedRequiredFields,
  detectOtherFileKind,
  buildInitialMapping,
} from "./matchHeaderToField";

const PREVIEW_ROW_COUNT = 20;

/** Each column's first non-blank value, so the mapping step shows a real sample. */
const firstFilledValues = (
  headers: string[],
  rows: Record<string, string>[]
): Record<string, string> =>
  Object.fromEntries(
    headers.map((header) => [
      header,
      rows.find((row) => row?.[header]?.trim())?.[header] ?? "",
    ])
  );

interface CsvUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: CsvUploadConfig;
}

type WizardStep = "upload" | "platform" | "mapping" | "results";
type JobAction = "validate" | "import";

const ALL_STEPS: WizardStep[] = ["upload", "platform", "mapping", "results"];

export function CsvUploadModal({
  isOpen,
  onClose,
  config,
}: CsvUploadModalProps) {
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const { message, confirm } = useNotification();
  const t = useTranslations("common.csvUpload");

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
  const activeActionRef = useRef<JobAction>("validate");
  // Same as the ref, but as state so the results footer re-renders with the right actions
  const [lastAction, setLastAction] = useState<JobAction | null>(null);

  const platforms: CsvSourcePlatformOption[] = useMemo(
    () =>
      config.sourcePlatforms ?? [
        { id: "appfolio", label: "AppFolio" },
        { id: "buildium", label: "Buildium" },
        { id: "yardi", label: "Yardi" },
        { id: "rentec", label: "Rentec Direct" },
        { id: "other", label: t("platforms.other") },
      ],
    [config.sourcePlatforms, t]
  );
  // Nothing to choose between — go straight from the file to the mapping.
  const skipPlatformStep = platforms.length === 1;
  const visibleSteps = skipPlatformStep
    ? ALL_STEPS.filter((step) => step !== "platform")
    : ALL_STEPS;

  const { notifications, connectionStatus } = useSSENotifications();
  const queryClient = useQueryClient();

  const finishJob = useCallback(
    (
      stage: "completed" | "failed",
      message: string,
      counts: CsvResultCounts
    ) => {
      setJobResult({ stage, message, ...counts });
      setActiveProcessId(null);
      config.onJobComplete?.({ stage, action: activeActionRef.current });
      // Imports don't finish as a mutation — refresh the setup checklist too
      if (activeActionRef.current === "import") {
        queryClient.invalidateQueries({
          queryKey: PROFILE_COMPLETION_KEYS.all,
        });
      }
    },
    [config, queryClient]
  );

  useEffect(() => {
    if (!activeProcessId) return;
    const match = notifications.find((n) => n.id === activeProcessId);
    if (!match) return;

    const meta: any = match.metadata || {};
    if (meta.stage === "completed" || meta.stage === "failed") {
      finishJob(meta.stage, match.message, {
        totalRows: meta.totalRows ?? meta.totalItems,
        validCount: meta.validCount,
        createdCount: meta.createdCount,
        errorCount: meta.errorCount,
        errors: meta.errors,
        leasingRequirements: meta.leasingRequirements,
      });
    }
  }, [notifications, activeProcessId, finishJob]);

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
    // Clear the previous file's headers so a failed parse can't reuse them
    setCsvHeaders([]);
    setPreviewValues({});
    if (!file) return;

    const handleParseError = () => message.error(t("messages.parseError"));

    import("papaparse")
      .then(({ default: Papa }) => {
        Papa.parse(file, {
          header: true,
          // A few rows, not one: a column can be blank on the first row (e.g. rent on a
          // multi-unit building) but filled further down
          preview: PREVIEW_ROW_COUNT,
          skipEmptyLines: true,
          complete: (results) => {
            const headers = (results.meta.fields || []).filter(Boolean);
            if (headers.length === 0) {
              handleParseError();
              return;
            }
            setCsvHeaders(headers);
            setPreviewValues(
              firstFilledValues(
                headers,
                results.data as Record<string, string>[]
              )
            );
          },
          error: handleParseError,
        });
      })
      .catch(handleParseError);
  };

  const handleClose = () => {
    setCsvFile(null);
    resetWizardState();
    onClose();
  };

  const handleSelectPlatform = async (platformId: string) => {
    setSelectedPlatform(platformId);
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
      message.error(t("messages.loadFieldsError"));
    } finally {
      setIsLoadingFields(false);
    }
  };

  const handleNextFromUpload = () => {
    if (skipPlatformStep) {
      handleSelectPlatform(platforms[0].id);
    } else {
      setWizardStep("platform");
    }
  };

  const handleMappingChange = (header: string, fieldKey: string) => {
    setColumnMapping((prev) => ({ ...prev, [header]: fieldKey }));
  };

  const unmappedRequired = getUnmappedRequiredFields(
    importFields,
    columnMapping
  );
  const otherFileKind = useMemo(
    () => detectOtherFileKind(csvHeaders, config.fileKind),
    [csvHeaders, config.fileKind]
  );

  const runWithMapping = async (
    action: JobAction,
    setLoading: (v: boolean) => void
  ) => {
    if (!csvFile) return;
    activeActionRef.current = action;
    setLastAction(action);
    setLoading(true);
    setWizardStep("results");
    setJobResult({ stage: "pending" });

    try {
      const serviceCall =
        action === "validate"
          ? config.serviceMethods.validateCsv
          : config.serviceMethods.importCsv;
      const resp = await serviceCall(csvFile, columnMapping);
      const processId = resp?.data?.processId;
      if (processId) {
        setActiveProcessId(String(processId));
      } else if (resp?.data?.totalRows !== undefined) {
        // Synchronous endpoint: the response already carries the finished counts
        finishJob(
          resp.success ? "completed" : "failed",
          resp.message,
          resp.data
        );
      } else {
        setJobResult({
          stage: "completed",
          message: resp?.message || t("messages.started"),
        });
      }
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        t(
          action === "validate"
            ? "messages.validateFailed"
            : "messages.importFailed"
        );
      setJobResult({ stage: "failed", message: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const isJobFinished = !!jobResult && jobResult.stage !== "pending";
  const validatedRowCount =
    lastAction === "validate" && jobResult?.stage === "completed"
      ? (jobResult.validCount ?? 0)
      : 0;

  // After validating, or after a failed / erroring run, go back and adjust the
  // mapping without re-uploading — the file and column mapping are still in state.
  const canRetryMapping =
    isJobFinished &&
    (lastAction === "validate" ||
      jobResult?.stage === "failed" ||
      (jobResult?.errorCount ?? 0) > 0);

  const handleBackToMapping = () => {
    setActiveProcessId(null);
    setJobResult(null);
    setWizardStep("mapping");
  };

  const handleValidateWithMapping = () =>
    runWithMapping("validate", setIsValidating);

  // Just validated, so skip the "import without validation?" confirmation
  const handleImportValidated = () => runWithMapping("import", setIsImporting);

  const handleImportWithMapping = () => {
    confirm({
      title: t("confirmImport.title"),
      message: t("confirmImport.message"),
      type: "warning",
      confirmText: t("confirmImport.confirm"),
      cancelText: t("confirmImport.cancel"),
      onConfirm: () => runWithMapping("import", setIsImporting),
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="large">
      <Modal.Header title={config.title} onClose={handleClose} />

      <Modal.Content>
        <div className="csv-wizard-steps" aria-label={t("progressLabel")}>
          {visibleSteps.map((step, idx) => {
            const currentIdx = visibleSteps.indexOf(wizardStep);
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
                  {t(`steps.${step}`)}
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
                instructionText={t("instructionText")}
              />
            </div>
            <div className="csv-template">
              <p>
                <Icon name="bx-download" />
                <Link href={config.templateUrl} prefetch={false} download>
                  {config.templateName}
                </Link>
              </p>
            </div>
          </>
        )}

        {wizardStep === "platform" && (
          <PlatformSelectStep
            platforms={platforms}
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
            otherFileKind={otherFileKind}
          />
        )}

        {wizardStep === "results" && jobResult && (
          <ResultsStep
            result={jobResult}
            isLiveConnected={connectionStatus === "connected"}
          />
        )}
      </Modal.Content>

      <Modal.Footer>
        {wizardStep === "upload" && (
          <>
            {isLoadingFields && (
              <span className="csv-wizard-loading">{t("loadingFields")}</span>
            )}
            <Button
              label={t("actions.cancel")}
              onClick={handleClose}
              className="btn-default"
            />
            <Button
              label={t("actions.next")}
              onClick={handleNextFromUpload}
              disabled={!csvFile || csvHeaders.length === 0 || isLoadingFields}
              className="btn-primary"
            />
          </>
        )}

        {wizardStep === "platform" && (
          <>
            <Button
              label={t("actions.back")}
              onClick={() => setWizardStep("upload")}
              className="btn-default"
            />
            {isLoadingFields && (
              <span className="csv-wizard-loading">{t("loadingFields")}</span>
            )}
          </>
        )}

        {wizardStep === "mapping" && (
          <>
            <Button
              label={t("actions.back")}
              onClick={() =>
                setWizardStep(skipPlatformStep ? "upload" : "platform")
              }
              className="btn-default"
            />
            <Button
              label={
                isValidating
                  ? t("actions.validating")
                  : t("actions.validateFirst")
              }
              onClick={handleValidateWithMapping}
              disabled={
                unmappedRequired.length > 0 || isValidating || isImporting
              }
              className="btn-outline"
            />
            <Button
              label={
                isImporting
                  ? t("actions.importing")
                  : t("actions.importDirectly")
              }
              onClick={handleImportWithMapping}
              disabled={
                unmappedRequired.length > 0 || isValidating || isImporting
              }
              className="btn-primary"
            />
          </>
        )}

        {wizardStep === "results" && (
          <>
            {canRetryMapping && (
              <Button
                label={t("actions.backToMapping")}
                onClick={handleBackToMapping}
                className="btn-default"
              />
            )}
            <Button
              label={t("actions.close")}
              onClick={handleClose}
              className={validatedRowCount > 0 ? "btn-outline" : "btn-primary"}
            />
            {validatedRowCount > 0 && (
              <Button
                label={t("actions.importValidated", {
                  count: validatedRowCount,
                })}
                onClick={handleImportValidated}
                disabled={isImporting}
                className="btn-primary"
              />
            )}
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
}

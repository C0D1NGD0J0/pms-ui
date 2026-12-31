"use client";

import { Icon } from "@components/Icon";
import { Link } from "@components/Link";
import { Badge } from "@components/Badge";
import { useTranslations } from "next-intl";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import React, { ChangeEvent, useEffect, useState, useRef } from "react";
import type {
  FacilityMeterSheet,
  MeterScanWarning,
  FacilityItem,
} from "@interfaces/facility.interface";
import {
  useRecordFacilityMeterReadings,
  useFacilityMeterSheet,
  useScanFacilityMeter,
} from "@hooks/useFacility";
import {
  FormField,
  FormInput,
  FormLabel,
  Checkbox,
  Button,
  Select,
  Modal,
} from "@components/FormElements";

type SheetRow = FacilityMeterSheet["rows"][number];

interface RowEntry {
  aiSuggestedReading?: number | null;
  warnings: MeterScanWarning[];
  photo?: { key: string; url?: string };
  confidence?: number;
  meterReset: boolean;
  // As typed; empty means the unit is skipped this round
  reading: string;
}

interface MeterReadingsModalProps {
  items: FacilityItem[];
  onClose: () => void;
  currency: string;
  isOpen: boolean;
  cuid: string;
  pid: string;
}

const emptyEntry: RowEntry = { reading: "", meterReset: false, warnings: [] };

export function MeterReadingsModal({
  currency,
  onClose,
  isOpen,
  items,
  cuid,
  pid,
}: MeterReadingsModalProps) {
  const t = useTranslations("facility");
  const meteredItems = items.filter(
    (item) => item.kind === "metered" && item.meter
  );
  const [itemKey, setItemKey] = useState("");
  const [entries, setEntries] = useState<Record<string, RowEntry>>({});
  const [formError, setFormError] = useState("");
  const [scanningAccountId, setScanningAccountId] = useState<string | null>(
    null
  );
  const photoInputRef = useRef<HTMLInputElement>(null);
  const scanTargetRef = useRef<string | null>(null);

  const selectedItem = meteredItems.find((item) => item.key === itemKey);
  const {
    data: sheet,
    isLoading: isSheetLoading,
    isError: isSheetError,
  } = useFacilityMeterSheet(cuid, pid, isOpen ? itemKey : "");
  const { mutateAsync: scanMeter } = useScanFacilityMeter(cuid, pid);
  const { mutate: saveReadings, isPending } = useRecordFacilityMeterReadings(
    cuid,
    pid,
    onClose
  );

  // Reset on open; the default item is the first metered one as of now, not when first mounted
  const firstMeteredKey = meteredItems[0]?.key ?? "";
  useEffect(() => {
    if (isOpen) {
      setItemKey(firstMeteredKey);
      setEntries({});
      setFormError("");
    }
  }, [isOpen, firstMeteredKey]);

  const unitLabel =
    sheet?.item.unitLabel ?? selectedItem?.meter?.unitLabel ?? "";
  const entryFor = (accountId: string) => entries[accountId] ?? emptyEntry;
  const updateEntry = (accountId: string, changes: Partial<RowEntry>) =>
    setEntries((current) => ({
      ...current,
      [accountId]: { ...(current[accountId] ?? emptyEntry), ...changes },
    }));

  /** Usage and cost for a row, or why the reading can't be saved yet. */
  const calculate = (row: SheetRow) => {
    const entry = entryFor(row.accountId);
    if (entry.reading === "") return null;
    const reading = Number(entry.reading);
    if (Number.isNaN(reading) || reading < 0) return null;
    const previous = entry.meterReset ? 0 : (row.lastReading ?? 0);
    if (reading < previous) return { isLower: true as const };
    const usage = reading - previous;
    return {
      isLower: false as const,
      costInCents: Math.round(usage * row.ratePerUnitInCents),
      usage,
    };
  };

  const rows = sheet?.rows ?? [];
  const readyRows = rows.filter((row) => calculate(row)?.isLower === false);
  const totalInCents = readyRows.reduce((sum, row) => {
    const result = calculate(row);
    return sum + (result && !result.isLower ? result.costInCents : 0);
  }, 0);

  const openCamera = (accountId: string) => {
    scanTargetRef.current = accountId;
    photoInputRef.current?.click();
  };

  const handlePhotoPicked = async (e: ChangeEvent<HTMLInputElement>) => {
    const photo = e.target.files?.[0];
    const accountId = scanTargetRef.current;
    e.target.value = "";
    if (!photo || !accountId || !itemKey) return;

    setScanningAccountId(accountId);
    try {
      const result = await scanMeter({ accountId, itemKey, photo });
      const { suggestion } = result;
      updateEntry(accountId, {
        photo: result.photo ?? undefined,
        aiSuggestedReading: suggestion.reading,
        confidence: suggestion.confidence,
        warnings: suggestion.warnings,
        ...(suggestion.reading !== null
          ? { reading: String(suggestion.reading) }
          : {}),
      });
    } catch {
      // The hook already told the user; they can type the reading instead
    } finally {
      setScanningAccountId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hasLowerReading = rows.some((row) => calculate(row)?.isLower);
    if (hasLowerReading) {
      setFormError(t("readings.lowerThanLast"));
      return;
    }
    if (readyRows.length === 0) {
      setFormError(t("readings.noneEntered"));
      return;
    }
    setFormError("");
    saveReadings({
      itemKey,
      readings: readyRows.map((row) => {
        const entry = entryFor(row.accountId);
        return {
          accountId: row.accountId,
          currentReading: Number(entry.reading),
          ...(entry.meterReset ? { meterReset: true } : {}),
          ...(entry.photo ? { photoKey: entry.photo.key } : {}),
          ...(entry.aiSuggestedReading !== undefined
            ? { aiSuggestedReading: entry.aiSuggestedReading }
            : {}),
        };
      }),
    });
  };

  const readingNote = (row: SheetRow) => {
    const entry = entryFor(row.accountId);
    const result = calculate(row);
    if (result?.isLower) {
      return (
        <Badge variant="danger" text={t("readings.warnings.lower_than_last")} />
      );
    }
    const warning = entry.warnings.find((code) => code !== "lower_than_last");
    if (warning) {
      return (
        <Badge variant="warning" text={t(`readings.warnings.${warning}`)} />
      );
    }
    if (entry.aiSuggestedReading == null || entry.reading === "") return null;
    return Number(entry.reading) === entry.aiSuggestedReading ? (
      <Badge
        variant="primary"
        text={t("readings.aiSuggested", {
          confidence: Math.round((entry.confidence ?? 0) * 100),
        })}
      />
    ) : (
      <Badge variant="neutral" text={t("readings.typed")} />
    );
  };

  const columns: TableColumn<SheetRow>[] = [
    {
      title: t("property.unit"),
      dataIndex: "unitNumber",
      key: "unitNumber",
      render: (unitNumber: string | null) => (
        <strong>{unitNumber ?? "—"}</strong>
      ),
    },
    {
      title: t("readings.last"),
      dataIndex: "lastReading",
      key: "lastReading",
      render: (lastReading: number | null, row) =>
        lastReading === null ? (
          <span className="text-muted">{t("readings.noReading")}</span>
        ) : (
          <div>
            <div>
              {lastReading.toLocaleString()} {unitLabel}
            </div>
            {row.lastReadingDate && (
              <div className="table-secondary-text">
                {formatDate(row.lastReadingDate, {
                  displayFormat: "shortMonth",
                })}
              </div>
            )}
          </div>
        ),
    },
    {
      title: t("readings.newReading"),
      dataIndex: "accountId",
      key: "reading",
      render: (accountId: string, row) => (
        <div className="flex-col gap-xs">
          <FormInput
            type="number"
            id={`reading-${accountId}`}
            name={`reading-${accountId}`}
            value={entryFor(accountId).reading}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              updateEntry(accountId, { reading: e.target.value })
            }
            hasError={!!calculate(row)?.isLower}
            disabled={isPending}
          />
          {readingNote(row)}
        </div>
      ),
    },
    {
      title: t("readings.usage"),
      dataIndex: "accountId",
      key: "usage",
      render: (_: string, row) => {
        const result = calculate(row);
        return result && !result.isLower
          ? `${result.usage.toLocaleString()} ${unitLabel}`
          : "—";
      },
    },
    {
      title: t("readings.cost"),
      dataIndex: "accountId",
      key: "cost",
      render: (_: string, row) => {
        const result = calculate(row);
        return result && !result.isLower ? (
          <span className="payment-amount">
            {formatCurrency(result.costInCents, currency)}
          </span>
        ) : (
          "—"
        );
      },
    },
    {
      title: t("readings.photo"),
      dataIndex: "accountId",
      key: "photo",
      render: (accountId: string, row) => {
        const entry = entryFor(accountId);
        const isScanning = scanningAccountId === accountId;
        return (
          <div className="flex-col gap-xs">
            <div className="flex-row gap-xs align-center">
              <Button
                label={
                  isScanning
                    ? t("readings.scanning")
                    : entry.photo
                      ? t("readings.rescan")
                      : t("readings.scan")
                }
                className="btn btn-outline btn-sm"
                type="button"
                onClick={() => openCamera(accountId)}
                loading={isScanning}
                disabled={isPending || !!scanningAccountId}
                icon={<Icon name="bx-camera" />}
              />
              {entry.photo?.url && (
                <Link href={entry.photo.url} target="_blank" rel="noreferrer">
                  {t("readings.viewPhoto")}
                </Link>
              )}
            </div>
            {row.lastReading !== null && (
              <Checkbox
                id={`reset-${accountId}`}
                name={`reset-${accountId}`}
                checked={entry.meterReset}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  updateEntry(accountId, { meterReset: e.target.checked })
                }
                label={t("readings.meterReset")}
                disabled={isPending}
              />
            )}
          </div>
        );
      },
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="large" destroyOnHidden>
      <Modal.Header title={t("readings.title")} onClose={onClose} />
      <Modal.Content>
        <form
          id="facility-readings-form"
          className="resource-form"
          onSubmit={handleSubmit}
        >
          {/* One hidden picker; capture opens the rear camera on phones */}
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={handlePhotoPicked}
          />

          {meteredItems.length === 0 ? (
            <span className="text-muted">{t("readings.noMetered")}</span>
          ) : (
            <>
              <FormField error={{ msg: "", touched: false }}>
                <FormLabel htmlFor="meterItem" label={t("readings.item")} />
                <Select
                  id="meterItem"
                  name="meterItem"
                  value={itemKey}
                  options={meteredItems.map((item) => ({
                    label: item.name,
                    value: item.key,
                  }))}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                    setItemKey(e.target.value);
                    setEntries({});
                    setFormError("");
                  }}
                  disabled={isPending}
                />
                {selectedItem?.meter && (
                  <span className="field-hint">
                    {t("readings.subtitle", {
                      rate: formatCurrency(
                        selectedItem.meter.ratePerUnitInCents,
                        currency
                      ),
                      unit: selectedItem.meter.unitLabel,
                    })}
                  </span>
                )}
              </FormField>

              <Table
                columns={columns}
                dataSource={rows}
                rowKey="accountId"
                loading={isSheetLoading}
                pagination={false}
                // A failed load is not the same as no units on the meter
                emptyText={
                  isSheetError ? t("readings.loadError") : t("readings.noUnits")
                }
              />
              {/* Guidance, not a validation message: plain muted text */}
              <span className="text-muted">{t("readings.help")}</span>
              {formError && (
                <span className="field-hint field-hint--visible">
                  {formError}
                </span>
              )}
            </>
          )}
        </form>
      </Modal.Content>
      <Modal.Footer>
        <span className="text-muted">
          {t("readings.summary", {
            ready: readyRows.length,
            total: rows.length,
            amount: formatCurrency(totalInCents, currency),
          })}
        </span>
        <Button
          label={t("actions.cancel")}
          className="btn btn-default"
          type="button"
          onClick={onClose}
          disabled={isPending}
        />
        <Button
          label={isPending ? t("actions.saving") : t("readings.submit")}
          className="btn btn-primary"
          type="submit"
          formId="facility-readings-form"
          loading={isPending}
          disabled={isPending || !!scanningAccountId || readyRows.length === 0}
        />
      </Modal.Footer>
    </Modal>
  );
}

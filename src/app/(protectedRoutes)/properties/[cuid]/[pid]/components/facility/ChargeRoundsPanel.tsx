"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { useNotification } from "@hooks/useNotification";
import { PanelsWrapper, Panel } from "@components/Panel";
import type {
  FacilityChargeRound,
  FacilityItem,
} from "@interfaces/facility.interface";
import {
  useDeleteFacilityChargeRound,
  useFacilityChargeRounds,
} from "@hooks/useFacility";

interface ChargeRoundsPanelProps {
  onEdit: (round: FacilityChargeRound) => void;
  items: FacilityItem[];
  // Correcting or removing a round needs the facility update/delete grant
  canEdit: boolean;
  currency: string;
  cuid: string;
  pid: string;
}

/** Recent charge rounds staff entered, so a wrong amount can be fixed or a round removed. */
export function ChargeRoundsPanel({
  currency,
  canEdit,
  onEdit,
  items,
  cuid,
  pid,
}: ChargeRoundsPanelProps) {
  const t = useTranslations("facility");
  const { confirm } = useNotification();
  const { data: rounds = [], isLoading } = useFacilityChargeRounds(cuid, pid);
  const { mutate: deleteRound, isPending: isDeleting } =
    useDeleteFacilityChargeRound(cuid, pid);

  const itemName = (itemKey: string) =>
    items.find((item) => item.key === itemKey)?.name ?? itemKey;

  const handleDelete = (round: FacilityChargeRound) =>
    confirm({
      title: t("rounds.deleteTitle"),
      message: t("rounds.deleteMessage", {
        total: formatCurrency(round.totalInCents, currency),
        count: round.charges.length,
      }),
      confirmText: t("rounds.delete"),
      type: "warning",
      onConfirm: () => deleteRound(round.batchId),
    });

  const columns: TableColumn<FacilityChargeRound>[] = [
    {
      title: t("lease.date"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) =>
        formatDate(date, { displayFormat: "shortMonth" }),
    },
    {
      title: t("charge.item"),
      dataIndex: "itemKey",
      key: "itemKey",
      render: (itemKey: string, round) => (
        <div>
          <div>{itemName(itemKey)}</div>
          <div className="table-secondary-text">
            {round.isMeterRound
              ? t("rounds.meterRound")
              : round.expuid
                ? t("rounds.fromExpense")
                : round.description}
          </div>
        </div>
      ),
    },
    {
      title: t("rounds.units"),
      dataIndex: "charges",
      key: "units",
      render: (charges: FacilityChargeRound["charges"]) => charges.length,
    },
    {
      title: t("lease.amount"),
      dataIndex: "totalInCents",
      key: "totalInCents",
      render: (total: number) => (
        <span className="payment-amount">
          {formatCurrency(total, currency)}
        </span>
      ),
    },
    ...(canEdit
      ? [
          {
            title: "",
            dataIndex: "batchId",
            key: "actions",
            render: (_batchId: string, round: FacilityChargeRound) => (
              <div className="flex-row gap-xs">
                {/* Meter rounds are corrected by entering new readings */}
                {!round.isMeterRound && (
                  <button
                    type="button"
                    className="table-action-btn"
                    title={t("rounds.edit")}
                    onClick={() => onEdit(round)}
                  >
                    <Icon name="bx-edit" />
                  </button>
                )}
                <button
                  type="button"
                  className="table-action-btn"
                  title={t("rounds.delete")}
                  onClick={() => handleDelete(round)}
                  disabled={isDeleting}
                >
                  <Icon name="bx-trash" />
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  if (!isLoading && rounds.length === 0) return null;

  return (
    <div className="flex-row">
      <PanelsWrapper>
        <Panel variant="alt-2">
          <Table
            columns={columns}
            dataSource={rounds}
            rowKey="batchId"
            loading={isLoading}
            withHeader={true}
            headerTitle={t("rounds.title")}
            tableVariant="alt-2"
          />
        </Panel>
      </PanelsWrapper>
    </div>
  );
}

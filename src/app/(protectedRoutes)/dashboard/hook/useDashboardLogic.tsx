"use client";

import { TableColumn } from "@components/Table";
import { useCurrentUser } from "@hooks/useCurrentUser";
import {
  serviceRequestColumns,
  leaseStatusColumns,
  insightCardsData,
  occupancyColumns,
  serviceRequests,
  serviceTypeData,
  paymentColumns,
  leaseStatuses,
  occupancyData,
  priorityData,
  payments,
} from "@src/test-data/data";

export function useDashboardLogic() {
  const { user } = useCurrentUser();

  const today = new Date();
  const greeting =
    today.getHours() < 12
      ? "Good morning"
      : today.getHours() < 18
        ? "Good afternoon"
        : "Good evening";

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(today);

  return {
    user,
    greeting,
    formattedDate,
    insightCardsData,
    serviceRequestColumns: serviceRequestColumns as TableColumn<object>[],
    serviceRequests,
    paymentColumns: paymentColumns as TableColumn<object>[],
    payments,
    occupancyColumns: occupancyColumns as TableColumn<object>[],
    occupancyData,
    priorityData,
    serviceTypeData,
    leaseStatusColumns: leaseStatusColumns as TableColumn<object>[],
    leaseStatuses,
  };
}

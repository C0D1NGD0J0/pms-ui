import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import type { FacilityChargeRound } from "@interfaces/facility.interface";
import { ChargeRoundsPanel } from "@app/(protectedRoutes)/properties/[cuid]/[pid]/components/facility/ChargeRoundsPanel";

const mockDeleteRound = jest.fn();
const mockConfirm = jest.fn();
const rounds: FacilityChargeRound[] = [
  {
    batchId: "TYPED1",
    itemKey: "DIESEL1",
    description: "Diesel, March",
    createdAt: "2026-12-01T00:00:00.000Z",
    isMeterRound: false,
    expuid: null,
    totalInCents: 15000,
    charges: [{ accountId: "LUID-A1", amountInCents: 15000 }],
  },
  {
    batchId: "METER1",
    itemKey: "WATER1",
    description: "Borehole water",
    createdAt: "2026-11-30T00:00:00.000Z",
    isMeterRound: true,
    expuid: null,
    totalInCents: 3350,
    charges: [{ accountId: "LUID-A1", amountInCents: 3350 }],
  },
];

jest.mock("@hooks/useFacility", () => ({
  useFacilityChargeRounds: () => ({ data: rounds, isLoading: false }),
  useDeleteFacilityChargeRound: () => ({
    mutate: mockDeleteRound,
    isPending: false,
  }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ confirm: mockConfirm }),
}));

const items = [
  {
    key: "DIESEL1",
    name: "Generator diesel",
    category: "diesel" as const,
    kind: "variable" as const,
    amountInCents: 0,
  },
];

describe("ChargeRoundsPanel", () => {
  beforeEach(() => jest.clearAllMocks());

  it("lets staff edit typed rounds but not meter rounds", () => {
    const onEdit = jest.fn();
    render(
      <ChargeRoundsPanel
        cuid="CUID1"
        pid="PID1"
        items={items}
        currency="NGN"
        canEdit={true}
        onEdit={onEdit}
      />
    );

    const editButtons = screen.getAllByTitle("Edit round");
    expect(editButtons).toHaveLength(1);
    fireEvent.click(editButtons[0]);
    expect(onEdit).toHaveBeenCalledWith(rounds[0]);
    expect(screen.getAllByTitle("Delete round")).toHaveLength(2);
  });

  it("asks before deleting a round, then deletes it", () => {
    render(
      <ChargeRoundsPanel
        cuid="CUID1"
        pid="PID1"
        items={items}
        currency="NGN"
        canEdit={true}
        onEdit={jest.fn()}
      />
    );

    fireEvent.click(screen.getAllByTitle("Delete round")[0]);
    expect(mockDeleteRound).not.toHaveBeenCalled();
    mockConfirm.mock.calls[0][0].onConfirm();
    expect(mockDeleteRound).toHaveBeenCalledWith("TYPED1");
  });

  it("shows no edit or delete actions to staff without that permission", () => {
    render(
      <ChargeRoundsPanel
        cuid="CUID1"
        pid="PID1"
        items={items}
        currency="NGN"
        canEdit={false}
        onEdit={jest.fn()}
      />
    );

    expect(screen.queryByTitle("Edit round")).not.toBeInTheDocument();
    expect(screen.queryByTitle("Delete round")).not.toBeInTheDocument();
  });
});

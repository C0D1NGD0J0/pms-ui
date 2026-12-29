import React from "react";
import "@testing-library/jest-dom";
import type { FacilityItem } from "@interfaces/facility.interface";
import { fireEvent, render, screen, act } from "@testing-library/react";
import { MeterReadingsModal } from "@app/(protectedRoutes)/properties/[cuid]/[pid]/components/facility/MeterReadingsModal";

jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({ hasFeature: () => true }),
}));

const mockSaveReadings = jest.fn();
const mockScanMeter = jest.fn();
jest.mock("@hooks/useFacility", () => ({
  useFacilityMeterSheet: () => ({
    isLoading: false,
    data: {
      item: { key: "WATER1", name: "Borehole water", unitLabel: "m³" },
      rows: [
        {
          accountId: "LUID-A1",
          accountType: "lease",
          luid: "LUID-A1",
          puid: null,
          unitNumber: "A1",
          lastReading: 100,
          lastReadingDate: "2026-11-10T00:00:00.000Z",
          ratePerUnitInCents: 33500,
        },
        {
          accountId: "LUID-A2",
          accountType: "lease",
          luid: "LUID-A2",
          puid: null,
          unitNumber: "A2",
          lastReading: null,
          lastReadingDate: null,
          ratePerUnitInCents: 33500,
        },
      ],
    },
  }),
  useScanFacilityMeter: () => ({ mutateAsync: mockScanMeter }),
  useRecordFacilityMeterReadings: () => ({
    mutate: mockSaveReadings,
    isPending: false,
  }),
}));

const items: FacilityItem[] = [
  {
    key: "WATER1",
    name: "Borehole water",
    category: "water",
    kind: "metered",
    amountInCents: 0,
    meter: { unitLabel: "m³", ratePerUnitInCents: 33500 },
  },
];

const renderModal = () =>
  render(
    <MeterReadingsModal
      cuid="CUID1"
      pid="PID1"
      items={items}
      currency="NGN"
      isOpen={true}
      onClose={jest.fn()}
    />
  );

const readingInput = (accountId: string) =>
  document.getElementById(`reading-${accountId}`) as HTMLInputElement;
const submit = () =>
  fireEvent.submit(document.getElementById("facility-readings-form")!);

describe("MeterReadingsModal", () => {
  beforeEach(() => {
    mockSaveReadings.mockClear();
    mockScanMeter.mockReset();
  });

  it("works out usage from the last reading and saves only filled-in units", () => {
    renderModal();

    fireEvent.change(readingInput("LUID-A1"), { target: { value: "138" } });

    expect(screen.getByText("38 m³")).toBeInTheDocument();
    expect(screen.getByText(/1 of 2 ready/)).toBeInTheDocument();

    submit();
    expect(mockSaveReadings).toHaveBeenCalledWith({
      itemKey: "WATER1",
      readings: [{ accountId: "LUID-A1", currentReading: 138 }],
    });
  });

  it("blocks a reading lower than the last one unless the meter was reset", () => {
    renderModal();

    fireEvent.change(readingInput("LUID-A1"), { target: { value: "90" } });
    expect(screen.getByText("Lower than last reading")).toBeInTheDocument();
    submit();
    expect(mockSaveReadings).not.toHaveBeenCalled();

    fireEvent.click(document.getElementById("reset-LUID-A1")!);
    submit();
    expect(mockSaveReadings).toHaveBeenCalledWith({
      itemKey: "WATER1",
      readings: [
        { accountId: "LUID-A1", currentReading: 90, meterReset: true },
      ],
    });
  });

  it("pre-fills the AI reading and keeps the photo and suggestion as proof", async () => {
    mockScanMeter.mockResolvedValue({
      photo: { key: "facility/meter|||LUID-A1|||_1.jpg", url: "https://x" },
      previousReading: 100,
      unitLabel: "m³",
      suggestion: { reading: 150, confidence: 0.94, warnings: [] },
    });
    renderModal();

    const photoInput = document.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    fireEvent.click(screen.getAllByText("Scan meter")[0]);
    await act(async () => {
      fireEvent.change(photoInput, {
        target: {
          files: [new File(["x"], "meter.jpg", { type: "image/jpeg" })],
        },
      });
    });

    expect(readingInput("LUID-A1")).toHaveValue(150);
    expect(screen.getByText("AI suggested · 94%")).toBeInTheDocument();

    submit();
    expect(mockSaveReadings).toHaveBeenCalledWith({
      itemKey: "WATER1",
      readings: [
        {
          accountId: "LUID-A1",
          currentReading: 150,
          photoKey: "facility/meter|||LUID-A1|||_1.jpg",
          aiSuggestedReading: 150,
        },
      ],
    });
  });
});

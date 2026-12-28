import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { facilitySettingsSchema } from "@validations/facility.validations";
import type { PropertyFacilitySettings } from "@interfaces/facility.interface";
import { FacilitySettingsModal } from "@app/(protectedRoutes)/properties/[cuid]/[pid]/components/facility/FacilitySettingsModal";

const mockSaveSettings = jest.fn();
jest.mock("@hooks/useFacility", () => ({
  useUpdateFacilitySettings: () => ({
    mutate: mockSaveSettings,
    isPending: false,
  }),
}));

const waterSettings: PropertyFacilitySettings = {
  billingFrequency: "quarterly",
  lowBalanceThresholdInCents: 5000,
  items: [
    {
      key: "WATER1",
      name: "Borehole water",
      category: "water",
      kind: "metered",
      amountInCents: 9000,
      meter: { unitLabel: "m³", ratePerUnitInCents: 450 },
    },
  ],
};

const renderModal = (settings: PropertyFacilitySettings | null) =>
  render(
    <FacilitySettingsModal
      settings={settings}
      isOpen={true}
      onClose={jest.fn()}
      cuid="CUID1"
      pid="PID1"
    />
  );

const pickCategory = (index: number, label: string) => {
  fireEvent.click(document.getElementById(`item-category-${index}`)!);
  fireEvent.click(screen.getByRole("option", { name: label }));
};

describe("FacilitySettingsModal — category decides the billing type", () => {
  beforeEach(() => mockSaveSettings.mockClear());

  it("shows the type as fixed, not as a choice, for a flat service like cleaning", () => {
    renderModal(null);

    const kindField = document.getElementById(
      "item-kind-0"
    ) as HTMLInputElement;
    expect(kindField.tagName).toBe("INPUT");
    expect(kindField).toBeDisabled();
    expect(kindField).toHaveValue("Fixed · charged automatically each period");
  });

  it("offers only metered and variable for a utility like water", () => {
    renderModal(waterSettings);

    fireEvent.click(document.getElementById("item-kind-0")!);
    expect(screen.getByRole("option", { name: "Metered" })).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Variable" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Fixed" })
    ).not.toBeInTheDocument();
    expect(document.getElementById("item-unit-0")).toHaveValue("m³");
  });

  it("switching a metered utility to cleaning makes it fixed and drops the meter", () => {
    renderModal(waterSettings);

    pickCategory(0, "Cleaning");

    expect(document.getElementById("item-kind-0")).toHaveValue(
      "Fixed · charged automatically each period"
    );
    expect(document.getElementById("item-unit-0")).not.toBeInTheDocument();

    fireEvent.submit(document.getElementById("facility-settings-form")!);
    expect(mockSaveSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [
          {
            key: "WATER1",
            name: "Borehole water",
            category: "cleaning",
            kind: "fixed",
            amountInCents: 9000,
          },
        ],
      })
    );
  });

  it("labels the maintenance category as estate upkeep", () => {
    renderModal(null);

    fireEvent.click(document.getElementById("item-category-0")!);
    expect(
      screen.getByRole("option", { name: "Estate upkeep" })
    ).toBeInTheDocument();
  });
});

describe("FacilitySettingsModal — older items that break the category rule", () => {
  it("flags them as soon as the modal opens, not only on Save", () => {
    renderModal({
      ...waterSettings,
      items: [
        {
          key: "OLD1",
          name: "Shared repairs",
          category: "maintenance",
          kind: "variable",
          amountInCents: 15000,
        },
      ],
    });

    expect(
      screen.getByText(
        "This category is billed differently. Pick the Other category to keep this billing type."
      )
    ).toBeInTheDocument();
  });
});

describe("facilitySettingsSchema — kind must fit the category", () => {
  const values = (category: string, kind: string) => ({
    billingFrequency: "quarterly",
    lowBalanceThreshold: 50,
    items: [
      { name: "Service", category, kind, amount: 100, unitLabel: "", rate: 0 },
    ],
  });

  it("accepts a kind the category allows", () => {
    expect(
      facilitySettingsSchema.safeParse(values("diesel", "variable")).success
    ).toBe(true);
  });

  it("rejects cleaning billed as variable, on the kind field", () => {
    const result = facilitySettingsSchema.safeParse(
      values("cleaning", "variable")
    );
    expect(result.success).toBe(false);
    expect(result.error!.issues[0]).toEqual(
      expect.objectContaining({
        path: ["items", 0, "kind"],
        message: "settings.errors.kindNotAllowed",
      })
    );
  });
});

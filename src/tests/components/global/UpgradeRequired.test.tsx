import React from "react";
import "@testing-library/jest-dom";
import { findUnlockingPlan } from "@utils/planLimits";
import { fireEvent, render, screen } from "@testing-library/react";
import { UpgradeRequired, UpgradeHint } from "@components/UpgradeRequired";
import type { ISubscriptionPlan } from "@interfaces/subscription.interface";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@hooks/useCurrentUser", () => ({
  useCurrentUser: () => ({
    user: {
      client: { cuid: "CUID1" },
      subscription: { plan: { name: "growth" } },
    },
  }),
}));
let mockPlans: ISubscriptionPlan[] | undefined;
jest.mock("@hooks/useGetSubscriptionPlans", () => ({
  useGetSubscriptionPlans: () => ({ data: mockPlans }),
}));

const plan = (
  planName: ISubscriptionPlan["planName"],
  displayOrder: number,
  entitlements: Record<string, boolean>,
  featureList: string[]
) =>
  ({
    planName,
    name: planName[0].toUpperCase() + planName.slice(1),
    displayOrder,
    entitlements,
    featureList,
  }) as ISubscriptionPlan;

const PLANS = [
  plan("enterprise", 4, { facilityWallet: true, inspectionService: true }, [
    "Everything in Portfolio",
    "Priority support",
  ]),
  plan("growth", 2, { facilityWallet: false, inspectionService: true }, [
    "Up to 15 properties & 100 units",
    "Property Inspections",
  ]),
  plan("portfolio", 3, { facilityWallet: true, inspectionService: true }, [
    "Up to 30 properties & 300 units",
    "Everything in Growth",
    "Facility Management & facility wallet",
  ]),
  plan("essential", 1, { facilityWallet: false, inspectionService: false }, [
    "Rent collection",
  ]),
];

describe("findUnlockingPlan", () => {
  it("picks the cheapest higher plan with the feature and drops the 'Everything in' line", () => {
    const result = findUnlockingPlan(PLANS, "facilityWallet", "growth");

    expect(result!.plan.planName).toBe("portfolio");
    expect(result!.additions).toEqual([
      "Up to 30 properties & 300 units",
      "Facility Management & facility wallet",
    ]);
  });

  it("never offers the current plan or one below it", () => {
    expect(
      findUnlockingPlan(PLANS, "inspectionService", "essential")!.plan.planName
    ).toBe("growth");
    // Portfolio already has the wallet, so the next plan up is Enterprise
    expect(
      findUnlockingPlan(PLANS, "facilityWallet", "portfolio")!.plan.planName
    ).toBe("enterprise");
  });

  it("returns null without plan data or a feature key", () => {
    expect(findUnlockingPlan(undefined, "facilityWallet", "growth")).toBeNull();
    expect(findUnlockingPlan(PLANS, undefined, "growth")).toBeNull();
  });
});

describe("UpgradeRequired", () => {
  it("names the plan that unlocks the feature and lists what it adds", () => {
    mockPlans = PLANS;
    render(
      <UpgradeRequired
        featureKey="facilityWallet"
        feature="Facility Management"
      />
    );

    expect(
      screen.getByText("Facility Management is included in the Portfolio plan.")
    ).toBeInTheDocument();
    expect(screen.getByText("What Portfolio adds:")).toBeInTheDocument();
    expect(
      screen.getByText(/Facility Management & facility wallet/)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Everything in Growth/)).not.toBeInTheDocument();
  });

  it("shows no feature list rather than a made-up one when plans haven't loaded", () => {
    mockPlans = undefined;
    render(
      <UpgradeRequired
        featureKey="facilityWallet"
        feature="Facility Management"
      />
    );

    expect(
      screen.getByText(
        "Facility Management is not available on your current plan. Upgrade to unlock it."
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});

describe("UpgradeHint", () => {
  it("is a text-style Button that opens the upgrade prompt", () => {
    const onClick = jest.fn();
    render(<UpgradeHint onClick={onClick} />);

    const link = screen.getByRole("button", { name: /Upgrade to unlock/ });
    expect(link).toHaveClass("btn btn-text upgrade-hint");
    expect(link).toHaveAttribute("type", "button");
    fireEvent.click(link);
    expect(onClick).toHaveBeenCalled();
  });
});

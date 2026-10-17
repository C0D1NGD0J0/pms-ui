import { UnitTypeEnum } from "@interfaces/unit.interface";
import { createUnitSchema } from "@validations/unit.validations";

const unit = (fees: Record<string, unknown>) => ({
  unitNumber: "101",
  unitType: UnitTypeEnum.RESIDENTIAL,
  floor: 1,
  specifications: { totalArea: 850, bedrooms: 2, bathrooms: 1 },
  amenities: {},
  utilities: {},
  fees,
});

const rentErrors = (fees: Record<string, unknown>) => {
  const result = createUnitSchema(UnitTypeEnum.RESIDENTIAL).safeParse(
    unit(fees)
  );
  return result.success
    ? []
    : result.error.issues.filter(
        (issue) => issue.path.join(".") === "fees.rentAmount"
      );
};

describe("createUnitSchema — rent limit follows the currency", () => {
  it("accepts a realistic naira rent above the dollar limit", () => {
    expect(
      rentErrors({
        currency: "NGN",
        rentAmount: 1500000,
        securityDeposit: 1500000,
      })
    ).toEqual([]);
  });

  it("rejects a rent above the limit in US dollars", () => {
    expect(
      rentErrors({
        currency: "USD",
        rentAmount: 1500000,
        securityDeposit: 1000,
      })
    ).toHaveLength(1);
  });

  it("accepts a currency outside the old fixed list, since the property sets it", () => {
    expect(
      createUnitSchema(UnitTypeEnum.RESIDENTIAL).safeParse(
        unit({ currency: "ZAR", rentAmount: 18000, securityDeposit: 18000 })
      ).success
    ).toBe(true);
  });
});

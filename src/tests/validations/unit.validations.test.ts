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

describe("createUnitSchema — residential rooms", () => {
  const parse = (specifications: Record<string, unknown>) =>
    createUnitSchema(UnitTypeEnum.RESIDENTIAL).safeParse({
      ...unit({ currency: "CAD", rentAmount: 1400, securityDeposit: 1400 }),
      specifications: { totalArea: 520, ...specifications },
    });

  it("accepts a studio with 0 bedrooms, as the API and unit CSV do", () => {
    expect(parse({ bedrooms: 0, bathrooms: 1 }).success).toBe(true);
  });

  it("checks bathrooms", () => {
    const result = parse({ bedrooms: 1, bathrooms: -1 });
    expect(result.success).toBe(false);
    expect(
      !result.success &&
        result.error.issues.map((issue) => issue.path.join("."))
    ).toContain("specifications.bathrooms");
  });
});

describe("createUnitSchema — units owned by someone else", () => {
  const noRent = { ...unit({ currency: "NGN", rentAmount: 0 }) };
  const rentIssue = (
    result: ReturnType<ReturnType<typeof createUnitSchema>["safeParse"]>
  ) =>
    result.success
      ? undefined
      : result.error.issues.find((i) => i.path.join(".") === "fees.rentAmount");

  it("still requires rent on a unit the PM rents out", () => {
    const result = createUnitSchema(UnitTypeEnum.RESIDENTIAL).safeParse(noRent);

    expect(rentIssue(result)).toBeDefined();
  });

  it("makes rent optional once an outside owner is named", () => {
    const result = createUnitSchema(UnitTypeEnum.RESIDENTIAL, {
      ownedExternally: true,
    }).safeParse({ ...noRent, unitOwner: { name: "Ada Okafor" } });

    expect(rentIssue(result)).toBeUndefined();
  });

  it("requires the owner's name when the owner section is used", () => {
    const result = createUnitSchema(UnitTypeEnum.RESIDENTIAL, {
      ownedExternally: true,
    }).safeParse({ ...noRent, unitOwner: { name: "" } });

    expect(result.success).toBe(false);
  });
});

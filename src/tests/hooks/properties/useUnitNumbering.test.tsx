import { renderHook, act } from "@testing-library/react";
import { defaultUnitValues, UnitFormValues } from "@interfaces/unit.interface";
import { useUnitNumbering } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab/hook/useUnitNumbering";

const unit = (unitNumber: string, floor: number): UnitFormValues => ({
  ...defaultUnitValues,
  unitNumber,
  floor,
});

const renderNumbering = (
  currentFloor: number,
  existing: UnitFormValues[],
  scheme: string
) => {
  const hook = renderHook(() =>
    useUnitNumbering({
      currentUnit: unit("", currentFloor),
      existingUnits: existing,
    })
  );
  act(() => hook.result.current.setUnitNumberingScheme(scheme));
  return hook.result;
};

describe("useUnitNumbering — basement and ground floors", () => {
  const upperFloors = [unit("1001", 1), unit("1002", 1)];

  it.each(["alpha", "floor"])(
    "suggests B{level}-{nn} / G-{nn} below grade for the %s scheme",
    (scheme) => {
      expect(
        renderNumbering(
          -1,
          upperFloors,
          scheme
        ).current.generateNextUnitNumber()
      ).toBe("B1-01");
      expect(
        renderNumbering(0, upperFloors, scheme).current.generateNextUnitNumber()
      ).toBe("G-01");
    }
  );

  it("continues an existing basement sequence", () => {
    const existing = [...upperFloors, unit("B2-01", -2), unit("B2-02", -2)];

    expect(
      renderNumbering(-2, existing, "floor").current.generateNextUnitNumber()
    ).toBe("B2-03");
  });

  it("keeps floor-based numbering above ground", () => {
    expect(
      renderNumbering(1, upperFloors, "floor").current.generateNextUnitNumber()
    ).toBe("1003");
  });

  it("maps below-grade labels to their floor", () => {
    const result = renderNumbering(-1, [], "numeric");

    expect(
      result.current.validateUnitNumberFloorCorrelation("B1-01", -1).isValid
    ).toBe(true);
    expect(
      result.current.validateUnitNumberFloorCorrelation("G-01", 0).isValid
    ).toBe(true);
    expect(
      result.current.validateUnitNumberFloorCorrelation("B1-01", 2)
    ).toMatchObject({ isValid: false, suggestedFloor: -1 });
  });
});

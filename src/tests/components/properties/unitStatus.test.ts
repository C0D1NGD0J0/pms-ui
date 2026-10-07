import {
  getUnitStatus,
  isDraftUnit,
} from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab/view/unitStatus";

describe("getUnitStatus", () => {
  it("flags validation errors first, even on a draft", () => {
    expect(
      getUnitStatus({ isValid: false, isDraft: true, hasChanges: true })
    ).toBe("invalid");
  });

  it("marks valid drafts as new", () => {
    expect(
      getUnitStatus({ isValid: true, isDraft: true, hasChanges: false })
    ).toBe("new");
  });

  it("marks edited saved units as changed", () => {
    expect(
      getUnitStatus({ isValid: true, isDraft: false, hasChanges: true })
    ).toBe("changed");
  });

  it("marks untouched saved units as saved", () => {
    expect(
      getUnitStatus({ isValid: true, isDraft: false, hasChanges: false })
    ).toBe("saved");
  });
});

describe("isDraftUnit", () => {
  it("treats a unit without an id or propertyId as a draft", () => {
    expect(isDraftUnit({ puid: "u1" } as any)).toBe(true);
    expect(isDraftUnit({ puid: "u1", id: "i1" } as any)).toBe(true);
    expect(isDraftUnit({ puid: "u1", id: "i1", propertyId: "p1" } as any)).toBe(
      false
    );
  });
});

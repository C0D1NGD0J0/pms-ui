import { getPersonName } from "@utils/helpers";

describe("getPersonName", () => {
  it("prefers the personal full name over a business display name", () => {
    expect(
      getPersonName({
        fullName: "Sam Douglas",
        displayName: "Nacho Reality Inc.",
        email: "sam@example.com",
      })
    ).toBe("Sam Douglas");
  });

  it("falls back to displayName, then email, when no name was entered", () => {
    expect(
      getPersonName({ fullName: " ", displayName: "Nacho Reality Inc." })
    ).toBe("Nacho Reality Inc.");
    expect(getPersonName({ email: "ops@example.com" })).toBe("ops@example.com");
  });

  it("returns an empty string when nothing is available", () => {
    expect(getPersonName({})).toBe("");
  });
});

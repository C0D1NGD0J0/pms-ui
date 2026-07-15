import { generateUUID } from "@utils/uuid";

describe("generateUUID", () => {
  it("returns a valid UUID v4 format string", () => {
    const uuid = generateUUID();
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    expect(uuid).toMatch(uuidRegex);
  });

  it("returns unique values on each call", () => {
    const uuids = new Set(Array.from({ length: 100 }, () => generateUUID()));

    expect(uuids.size).toBe(100);
  });

  it("uses crypto.randomUUID when available", () => {
    const mockUUID = "12345678-1234-4234-8234-123456789abc";
    const originalRandomUUID = crypto.randomUUID;

    crypto.randomUUID = jest.fn().mockReturnValue(mockUUID);

    const result = generateUUID();

    expect(result).toBe(mockUUID);
    expect(crypto.randomUUID).toHaveBeenCalledTimes(1);

    crypto.randomUUID = originalRandomUUID;
  });

  it("falls back to manual generation when crypto.randomUUID is unavailable", () => {
    const originalRandomUUID = crypto.randomUUID;

    Object.defineProperty(crypto, "randomUUID", {
      value: undefined,
      configurable: true,
    });

    const uuid = generateUUID();
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    expect(uuid).toMatch(uuidRegex);

    Object.defineProperty(crypto, "randomUUID", {
      value: originalRandomUUID,
      configurable: true,
    });
  });
});

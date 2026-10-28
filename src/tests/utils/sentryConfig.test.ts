import { sampleRate } from "@utils/sentryConfig";

describe("sampleRate", () => {
  it("uses the env value when it's between 0 and 1", () => {
    expect(sampleRate("0.2", 0.05)).toBe(0.2);
    expect(sampleRate("0", 0.05)).toBe(0);
    expect(sampleRate("1", 0.05)).toBe(1);
  });

  it("falls back when the env value is unset or invalid", () => {
    expect(sampleRate(undefined, 0.05)).toBe(0.05);
    expect(sampleRate("", 0.05)).toBe(0.05);
    expect(sampleRate("abc", 0.05)).toBe(0.05);
    expect(sampleRate("1.5", 0.05)).toBe(0.05);
    expect(sampleRate("-0.1", 0.05)).toBe(0.05);
  });
});

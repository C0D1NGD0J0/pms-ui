import {
  reloadOnChunkLoadError,
  isChunkLoadError,
} from "@utils/chunkLoadError";

const chunkError = () => {
  const error = new Error("Loading chunk 123 failed.");
  error.name = "ChunkLoadError";
  return error;
};

// jsdom's location.reload can't be mocked; the return value and the stored
// timestamp show whether a reload was triggered.
describe("chunkLoadError", () => {
  beforeEach(() => {
    sessionStorage.clear();
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it("recognises chunk load failures", () => {
    expect(isChunkLoadError(chunkError())).toBe(true);
    expect(
      isChunkLoadError(
        new TypeError("Failed to fetch dynamically imported module: /x.js")
      )
    ).toBe(true);
    expect(isChunkLoadError(new Error("Network Error"))).toBe(false);
    expect(isChunkLoadError("Loading chunk 1 failed")).toBe(false);
  });

  it("reloads once and not again within the cooldown", () => {
    expect(reloadOnChunkLoadError(chunkError())).toBe(true);
    expect(sessionStorage.getItem("chunk-reload-at")).not.toBeNull();
    expect(reloadOnChunkLoadError(chunkError())).toBe(false);
  });

  it("ignores other errors", () => {
    expect(reloadOnChunkLoadError(new Error("boom"))).toBe(false);
    expect(sessionStorage.getItem("chunk-reload-at")).toBeNull();
  });
});

const RELOAD_STORAGE_KEY = "chunk-reload-at";
const RELOAD_COOLDOWN_MS = 60_000;

export const isChunkLoadError = (error: unknown): boolean => {
  if (!(error instanceof Error)) return false;

  return (
    error.name === "ChunkLoadError" ||
    /Loading (CSS )?chunk|Failed to fetch dynamically imported module/i.test(
      error.message
    )
  );
};

// A tab opened before a deploy asks for JS chunks the new deploy no longer
// serves; one reload picks up the new build. The cooldown stops a reload loop
// when the chunk is genuinely missing.
export const reloadOnChunkLoadError = (error: unknown): boolean => {
  if (!isChunkLoadError(error)) return false;

  try {
    const lastReloadAt = Number(sessionStorage.getItem(RELOAD_STORAGE_KEY));
    if (Date.now() - lastReloadAt < RELOAD_COOLDOWN_MS) return false;
    sessionStorage.setItem(RELOAD_STORAGE_KEY, String(Date.now()));
  } catch {
    // Without storage the cooldown can't stop a reload loop, so don't reload;
    // returning false lets the error boundary report it instead.
    return false;
  }

  window.location.reload();
  return true;
};

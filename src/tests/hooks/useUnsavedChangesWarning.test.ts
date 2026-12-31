import { renderHook } from "@testing-library/react";
import { useUnsavedChangesWarning } from "@hooks/useUnsavedChangesWarning";

const dispatchBeforeUnload = () => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event;
};

describe("useUnsavedChangesWarning", () => {
  it("asks the browser to confirm leaving while there are unsaved changes", () => {
    renderHook(() => useUnsavedChangesWarning(true));

    expect(dispatchBeforeUnload().defaultPrevented).toBe(true);
  });

  it("lets the page unload when nothing has changed", () => {
    renderHook(() => useUnsavedChangesWarning(false));

    expect(dispatchBeforeUnload().defaultPrevented).toBe(false);
  });

  it("stops warning once the changes are saved or the form unmounts", () => {
    const { rerender, unmount } = renderHook(
      ({ dirty }) => useUnsavedChangesWarning(dirty),
      { initialProps: { dirty: true } }
    );

    rerender({ dirty: false });
    expect(dispatchBeforeUnload().defaultPrevented).toBe(false);

    rerender({ dirty: true });
    unmount();
    expect(dispatchBeforeUnload().defaultPrevented).toBe(false);
  });
});

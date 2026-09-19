import { useDraggable } from "@hooks/useDraggable";
import { renderHook, act } from "@testing-library/react";

// ── PointerEvent polyfill (jsdom doesn't have it) ────────────────────────────

class PointerEventPolyfill extends MouseEvent {
  readonly pointerId: number;
  constructor(
    type: string,
    params: PointerEventInit & { pointerId?: number } = {}
  ) {
    super(type, params);
    this.pointerId = params.pointerId ?? 0;
  }
}
if (typeof globalThis.PointerEvent === "undefined") {
  (globalThis as unknown as Record<string, unknown>).PointerEvent =
    PointerEventPolyfill;
}

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockStorage: Record<string, unknown> = {};
jest.mock("@utils/storage", () => ({
  __esModule: true,
  default: {
    get: (key: string) => mockStorage[key] ?? null,
    set: (key: string, value: unknown) => {
      mockStorage[key] = value;
    },
  },
}));

Object.defineProperty(window, "innerWidth", { value: 1024, writable: true });
Object.defineProperty(window, "innerHeight", { value: 768, writable: true });

// ── Helpers ──────────────────────────────────────────────────────────────────

const DEFAULT_OPTS = {
  storageKey: "test-widget",
  defaultPosition: { x: 16, y: 100 },
};

/** Create a fake React.PointerEvent with setPointerCapture stubbed. */
function fakePointerEvent(x: number, y: number) {
  return {
    clientX: x,
    clientY: y,
    pointerId: 1,
    preventDefault: jest.fn(),
    target: {
      setPointerCapture: jest.fn(),
      releasePointerCapture: jest.fn(),
    },
  } as unknown as React.PointerEvent;
}

/** Dispatch a native PointerEvent on `document`. */
function firePointerMove(x: number, y: number) {
  const ev = new PointerEvent("pointermove", {
    clientX: x,
    clientY: y,
    bubbles: true,
  });
  document.dispatchEvent(ev);
}

function firePointerUp(x: number, y: number) {
  const ev = new PointerEvent("pointerup", {
    clientX: x,
    clientY: y,
    bubbles: true,
  });
  // Stub releasePointerCapture on the event target
  Object.defineProperty(ev, "target", {
    value: { releasePointerCapture: jest.fn() },
  });
  document.dispatchEvent(ev);
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe("useDraggable", () => {
  beforeEach(() => {
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
    document.body.classList.remove("is-dragging");
    Object.defineProperty(window, "innerWidth", {
      value: 1024,
      writable: true,
    });
    Object.defineProperty(window, "innerHeight", {
      value: 768,
      writable: true,
    });
  });

  // ── Initial state ────────────────────────────────────────────────────────

  it("returns default position when no saved value", () => {
    const { result } = renderHook(() => useDraggable(DEFAULT_OPTS));

    expect(result.current.position).toEqual({ x: 16, y: 100 });
    expect(result.current.didDrag.current).toBe(false);
  });

  it("restores saved position from localStorage", () => {
    mockStorage["test-widget"] = { x: 20, y: 300 };

    const { result } = renderHook(() => useDraggable(DEFAULT_OPTS));

    expect(result.current.position).toEqual({ x: 20, y: 300 });
  });

  it("clamps saved position to viewport bounds", () => {
    mockStorage["test-widget"] = { x: 2000, y: 2000 };

    const { result } = renderHook(() =>
      useDraggable({ ...DEFAULT_OPTS, elementSize: 45 })
    );

    expect(result.current.position.x).toBeLessThanOrEqual(1024 - 45);
    expect(result.current.position.y).toBeLessThanOrEqual(768 - 45);
  });

  it("provides onPointerDown handler", () => {
    const { result } = renderHook(() => useDraggable(DEFAULT_OPTS));
    expect(typeof result.current.onPointerDown).toBe("function");
  });

  // ── Axis locking ─────────────────────────────────────────────────────────

  it("locks x axis when axis is vertical", () => {
    mockStorage["test-vertical"] = { x: 999, y: 200 };

    const { result } = renderHook(() =>
      useDraggable({
        ...DEFAULT_OPTS,
        storageKey: "test-vertical",
        axis: "vertical",
      })
    );

    // x stays unclamped — vertical mode ignores x
    expect(result.current.position.x).toBe(999);
    expect(result.current.position.y).toBe(200);
  });

  it("locks y axis when axis is horizontal", () => {
    mockStorage["test-horizontal"] = { x: 200, y: 999 };

    const { result } = renderHook(() =>
      useDraggable({
        ...DEFAULT_OPTS,
        storageKey: "test-horizontal",
        axis: "horizontal",
      })
    );

    // y stays unclamped — horizontal mode ignores y
    expect(result.current.position.x).toBe(200);
    expect(result.current.position.y).toBe(999);
  });

  // ── Resize ───────────────────────────────────────────────────────────────

  it("re-clamps on window resize", () => {
    const { result } = renderHook(() =>
      useDraggable({
        ...DEFAULT_OPTS,
        storageKey: "test-resize",
        defaultPosition: { x: 16, y: 700 },
        elementSize: 45,
      })
    );

    expect(result.current.position.y).toBe(700);

    act(() => {
      Object.defineProperty(window, "innerHeight", {
        value: 400,
        writable: true,
      });
      window.dispatchEvent(new Event("resize"));
    });

    expect(result.current.position.y).toBeLessThanOrEqual(400 - 45);
  });

  it("uses custom element size for clamping", () => {
    mockStorage["test-size"] = { x: 1000, y: 750 };

    const { result } = renderHook(() =>
      useDraggable({
        ...DEFAULT_OPTS,
        storageKey: "test-size",
        elementSize: 80,
      })
    );

    expect(result.current.position.x).toBeLessThanOrEqual(1024 - 80);
    expect(result.current.position.y).toBeLessThanOrEqual(768 - 80);
  });

  // ── Drag threshold ───────────────────────────────────────────────────────

  it("does not start drag until threshold is exceeded", () => {
    const { result } = renderHook(() =>
      useDraggable({ ...DEFAULT_OPTS, threshold: 10 })
    );

    act(() => {
      result.current.onPointerDown(fakePointerEvent(100, 200));
    });

    // Move less than threshold (3px total) — should NOT start dragging
    act(() => firePointerMove(101, 202));

    expect(result.current.didDrag.current).toBe(false);
    expect(document.body.classList.contains("is-dragging")).toBe(false);

    // Clean up
    act(() => firePointerUp(101, 202));
  });

  it("starts drag after threshold is exceeded", () => {
    const { result } = renderHook(() =>
      useDraggable({ ...DEFAULT_OPTS, threshold: 5 })
    );

    act(() => {
      result.current.onPointerDown(fakePointerEvent(100, 200));
    });

    // Move past threshold
    act(() => firePointerMove(100, 220));

    expect(result.current.didDrag.current).toBe(true);
    expect(document.body.classList.contains("is-dragging")).toBe(true);

    act(() => firePointerUp(100, 220));
    expect(document.body.classList.contains("is-dragging")).toBe(false);
  });

  // ── Drag movement ────────────────────────────────────────────────────────

  it("updates position during drag", () => {
    const { result } = renderHook(() =>
      useDraggable({ ...DEFAULT_OPTS, defaultPosition: { x: 100, y: 100 } })
    );

    act(() => {
      result.current.onPointerDown(fakePointerEvent(200, 300));
    });

    // Move 50px right and 50px down (position uses right/bottom, so dx
    // is subtracted from x and dy is subtracted from y)
    act(() => firePointerMove(250, 350));

    expect(result.current.position.x).toBe(50); // 100 - 50
    expect(result.current.position.y).toBe(50); // 100 - 50

    act(() => firePointerUp(250, 350));
  });

  it("persists final position to localStorage on drag end", () => {
    const { result } = renderHook(() =>
      useDraggable({
        ...DEFAULT_OPTS,
        storageKey: "persist-test",
        defaultPosition: { x: 100, y: 100 },
      })
    );

    act(() => {
      result.current.onPointerDown(fakePointerEvent(200, 300));
    });

    act(() => firePointerMove(230, 330));
    act(() => firePointerUp(230, 330));

    expect(mockStorage["persist-test"]).toEqual({ x: 70, y: 70 });
  });

  it("does not persist position if drag threshold was not met (click)", () => {
    const { result } = renderHook(() =>
      useDraggable({
        ...DEFAULT_OPTS,
        storageKey: "no-persist",
        threshold: 10,
      })
    );

    act(() => {
      result.current.onPointerDown(fakePointerEvent(100, 200));
    });

    // Tiny move — under threshold
    act(() => firePointerMove(102, 201));
    act(() => firePointerUp(102, 201));

    // Storage is null (cleared by hook init), not a position object
    expect(mockStorage["no-persist"]).toBeNull();
    expect(result.current.didDrag.current).toBe(false);
  });

  // ── Axis-locked drag ─────────────────────────────────────────────────────

  it("only moves vertically when axis is vertical", () => {
    const { result } = renderHook(() =>
      useDraggable({
        ...DEFAULT_OPTS,
        defaultPosition: { x: 100, y: 300 },
        axis: "vertical",
      })
    );

    act(() => {
      result.current.onPointerDown(fakePointerEvent(200, 400));
    });

    // Move both axes — only y should change
    act(() => firePointerMove(250, 350));

    expect(result.current.position.x).toBe(100); // unchanged
    expect(result.current.position.y).toBe(350); // 300 - (350-400) = 350

    act(() => firePointerUp(250, 350));
  });

  it("only moves horizontally when axis is horizontal", () => {
    const { result } = renderHook(() =>
      useDraggable({
        ...DEFAULT_OPTS,
        defaultPosition: { x: 100, y: 300 },
        axis: "horizontal",
      })
    );

    act(() => {
      result.current.onPointerDown(fakePointerEvent(200, 400));
    });

    // Move both axes — only x should change
    act(() => firePointerMove(250, 350));

    expect(result.current.position.x).toBe(50); // 100 - 50
    expect(result.current.position.y).toBe(300); // unchanged

    act(() => firePointerUp(250, 350));
  });

  // ── Cleanup ──────────────────────────────────────────────────────────────

  it("removes global listeners on pointer up", () => {
    const removeSpy = jest.spyOn(document, "removeEventListener");
    const { result } = renderHook(() => useDraggable(DEFAULT_OPTS));

    act(() => {
      result.current.onPointerDown(fakePointerEvent(100, 200));
    });

    act(() => firePointerMove(100, 220));
    act(() => firePointerUp(100, 220));

    expect(removeSpy).toHaveBeenCalledWith("pointermove", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("pointerup", expect.any(Function));

    removeSpy.mockRestore();
  });

  it("cleans up is-dragging class on pointer up", () => {
    const { result } = renderHook(() => useDraggable(DEFAULT_OPTS));

    act(() => {
      result.current.onPointerDown(fakePointerEvent(100, 200));
    });

    act(() => firePointerMove(100, 220));
    expect(document.body.classList.contains("is-dragging")).toBe(true);

    act(() => firePointerUp(100, 220));
    expect(document.body.classList.contains("is-dragging")).toBe(false);
  });

  it("cleans up listeners on unmount during active drag", () => {
    const removeSpy = jest.spyOn(document, "removeEventListener");
    const { result, unmount } = renderHook(() => useDraggable(DEFAULT_OPTS));

    act(() => {
      result.current.onPointerDown(fakePointerEvent(100, 200));
    });

    act(() => firePointerMove(100, 220));

    unmount();

    expect(removeSpy).toHaveBeenCalledWith("pointermove", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("pointerup", expect.any(Function));
    expect(document.body.classList.contains("is-dragging")).toBe(false);

    removeSpy.mockRestore();
  });
});

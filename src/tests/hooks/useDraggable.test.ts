import { useDraggable } from "@hooks/useDraggable";
import { renderHook, act } from "@testing-library/react";

// Mock storage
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

// Mock window dimensions
Object.defineProperty(window, "innerWidth", { value: 1024, writable: true });
Object.defineProperty(window, "innerHeight", { value: 768, writable: true });

describe("useDraggable", () => {
  beforeEach(() => {
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
    document.body.classList.remove("is-dragging");
  });

  it("returns default position when no saved value", () => {
    const { result } = renderHook(() =>
      useDraggable({
        storageKey: "test-widget",
        defaultPosition: { x: 16, y: 100 },
      })
    );

    expect(result.current.position).toEqual({ x: 16, y: 100 });
    expect(result.current.didDrag.current).toBe(false);
  });

  it("restores saved position from localStorage", () => {
    mockStorage["test-widget"] = { x: 20, y: 300 };

    const { result } = renderHook(() =>
      useDraggable({
        storageKey: "test-widget",
        defaultPosition: { x: 16, y: 100 },
      })
    );

    expect(result.current.position).toEqual({ x: 20, y: 300 });
  });

  it("clamps saved position to viewport bounds", () => {
    mockStorage["test-widget"] = { x: 2000, y: 2000 };

    const { result } = renderHook(() =>
      useDraggable({
        storageKey: "test-widget",
        defaultPosition: { x: 16, y: 100 },
        elementSize: 45,
      })
    );

    expect(result.current.position.x).toBeLessThanOrEqual(1024 - 45);
    expect(result.current.position.y).toBeLessThanOrEqual(768 - 45);
  });

  it("locks x axis when axis is vertical", () => {
    mockStorage["test-vertical"] = { x: 999, y: 200 };

    const { result } = renderHook(() =>
      useDraggable({
        storageKey: "test-vertical",
        defaultPosition: { x: 16, y: 100 },
        axis: "vertical",
      })
    );

    // x should remain unclamped (vertical doesn't clamp x)
    expect(result.current.position.x).toBe(999);
    expect(result.current.position.y).toBe(200);
  });

  it("locks y axis when axis is horizontal", () => {
    mockStorage["test-horizontal"] = { x: 200, y: 999 };

    const { result } = renderHook(() =>
      useDraggable({
        storageKey: "test-horizontal",
        defaultPosition: { x: 100, y: 16 },
        axis: "horizontal",
      })
    );

    // y should remain unclamped (horizontal doesn't clamp y)
    expect(result.current.position.x).toBe(200);
    expect(result.current.position.y).toBe(999);
  });

  it("provides onPointerDown handler", () => {
    const { result } = renderHook(() =>
      useDraggable({
        storageKey: "test-widget",
        defaultPosition: { x: 16, y: 100 },
      })
    );

    expect(typeof result.current.onPointerDown).toBe("function");
  });

  it("didDrag starts as false", () => {
    const { result } = renderHook(() =>
      useDraggable({
        storageKey: "test-widget",
        defaultPosition: { x: 16, y: 100 },
      })
    );

    expect(result.current.didDrag.current).toBe(false);
  });

  it("re-clamps on window resize", () => {
    const { result } = renderHook(() =>
      useDraggable({
        storageKey: "test-resize",
        defaultPosition: { x: 16, y: 700 },
        elementSize: 45,
      })
    );

    expect(result.current.position.y).toBe(700);

    // Shrink viewport
    act(() => {
      Object.defineProperty(window, "innerHeight", {
        value: 400,
        writable: true,
      });
      window.dispatchEvent(new Event("resize"));
    });

    expect(result.current.position.y).toBeLessThanOrEqual(400 - 45);

    // Restore
    Object.defineProperty(window, "innerHeight", {
      value: 768,
      writable: true,
    });
  });

  it("uses custom element size for clamping", () => {
    mockStorage["test-size"] = { x: 1000, y: 750 };

    const { result } = renderHook(() =>
      useDraggable({
        storageKey: "test-size",
        defaultPosition: { x: 16, y: 100 },
        elementSize: 80,
      })
    );

    expect(result.current.position.x).toBeLessThanOrEqual(1024 - 80);
    expect(result.current.position.y).toBeLessThanOrEqual(768 - 80);
  });

  it("defaults axis to both", () => {
    mockStorage["test-both"] = { x: 500, y: 400 };

    const { result } = renderHook(() =>
      useDraggable({
        storageKey: "test-both",
        defaultPosition: { x: 16, y: 100 },
      })
    );

    // Both axes clamped within viewport
    expect(result.current.position.x).toBe(500);
    expect(result.current.position.y).toBe(400);
  });
});

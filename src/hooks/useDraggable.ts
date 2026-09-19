/**
 * useDraggable — makes a floating element draggable via pointer events.
 *
 * HOW IT WORKS:
 *
 * 1. POSITION STATE
 *    The hook tracks the element's position as { x, y } where x = CSS `right`
 *    and y = CSS `bottom`. The consumer applies these as inline styles.
 *    Position is persisted to localStorage so the widget stays where you left it.
 *
 * 2. POINTER DOWN (drag starts)
 *    When the user presses down on the element, we record the starting mouse
 *    position and the element's current position. We then attach two global
 *    listeners: one for "pointermove" (tracks the drag) and one for "pointerup"
 *    (ends the drag). We use pointer capture so the drag works even if the
 *    cursor leaves the element.
 *
 * 3. THRESHOLD
 *    We don't start dragging immediately — the mouse must move at least
 *    `threshold` pixels first. This prevents accidental drags when the user
 *    just wants to click. The `didDrag` ref lets the consumer distinguish
 *    between a click and a drag (check `didDrag.current` in your onClick).
 *
 * 4. CLAMPING
 *    The position is always clamped to keep the element within the viewport.
 *    The `elementSize` option tells us how big the element is so we can
 *    calculate the maximum allowed position. On window resize, we re-clamp.
 *
 * 5. AXIS LOCKING
 *    The `axis` option restricts movement to "horizontal", "vertical", or
 *    "both". When locked to one axis, the other axis keeps its original value.
 *
 * 6. CLEANUP
 *    The move/up listeners are created fresh each drag and removed on pointer
 *    up. A ref (`listeners`) holds the active handlers so we can also clean
 *    them up if the component unmounts mid-drag.
 */
import storage from "@utils/storage";
import {
  useLayoutEffect,
  useCallback,
  useEffect,
  useState,
  useRef,
} from "react";

type Axis = "both" | "horizontal" | "vertical";
interface Position {
  x: number;
  y: number;
}

interface UseDraggableOptions {
  /** localStorage key for persisting position */
  storageKey: string;
  /** Default position — x maps to CSS `right`, y maps to CSS `bottom` */
  defaultPosition: Position;
  /** Constrain movement to one axis. Default: "both" */
  axis?: Axis;
  /** Min pixels before a drag starts (avoids accidental drags on click). Default: 5 */
  threshold?: number;
  /** Element width/height in px — used for viewport clamping. Default: 45 */
  elementSize?: number;
}

/** Keep position within viewport bounds, respecting axis lock. */
function clamp(pos: Position, size: number, axis: Axis): Position {
  if (typeof window === "undefined") return pos;
  const maxX = window.innerWidth - size;
  const maxY = window.innerHeight - size;
  return {
    x: axis === "vertical" ? pos.x : Math.max(0, Math.min(pos.x, maxX)),
    y: axis === "horizontal" ? pos.y : Math.max(0, Math.min(pos.y, maxY)),
  };
}

/** Calculate new position from the drag delta, respecting axis lock. */
function calcPosition(
  start: Position,
  dx: number,
  dy: number,
  axis: Axis
): Position {
  return {
    x: axis === "vertical" ? start.x : start.x - dx,
    y: axis === "horizontal" ? start.y : start.y - dy,
  };
}

/** Measure drag distance along the active axis. */
function dragDistance(dx: number, dy: number, axis: Axis): number {
  if (axis === "vertical") return Math.abs(dy);
  if (axis === "horizontal") return Math.abs(dx);
  return Math.abs(dx) + Math.abs(dy);
}

export function useDraggable({
  storageKey,
  defaultPosition,
  axis = "both",
  threshold = 5,
  elementSize = 45,
}: UseDraggableOptions) {
  const [position, setPosition] = useState<Position>(defaultPosition);

  // Refs for tracking drag state (does don't trigger re-renders)
  const isDragging = useRef(false);
  const didDrag = useRef(false);
  const startMouse = useRef({ x: 0, y: 0 });
  const startPos = useRef<Position>(defaultPosition);

  // Holds the active move/up listeners so we can clean them up on unmount
  const listeners = useRef<{
    move: (e: PointerEvent) => void;
    up: (e: PointerEvent) => void;
  } | null>(null);

  // Restore saved position before first paint
  useLayoutEffect(() => {
    const saved = storage.get<unknown>(storageKey, "local");
    if (saved && typeof saved === "object" && "x" in saved && "y" in saved) {
      const pos = saved as Position;
      if (!isNaN(pos.x) && !isNaN(pos.y)) {
        setPosition(clamp(pos, elementSize, axis));
      }
    } else {
      storage.set(storageKey, null, "local");
    }
  }, [storageKey]);

  // The main drag handler — attach to the drag handle via onPointerDown
  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      didDrag.current = false;
      isDragging.current = false;
      startMouse.current = { x: e.clientX, y: e.clientY };
      startPos.current = position;

      // Helper: compute dx/dy from the starting mouse position
      const delta = (ev: PointerEvent) => ({
        dx: ev.clientX - startMouse.current.x,
        dy: ev.clientY - startMouse.current.y,
      });

      // Called on every mouse move while pressed
      const onMove = (ev: PointerEvent) => {
        const { dx, dy } = delta(ev);

        // Wait until the user moves past the threshold before starting the drag
        if (!isDragging.current) {
          if (dragDistance(dx, dy, axis) < threshold) return;
          isDragging.current = true;
          didDrag.current = true;
          document.body.classList.add("is-dragging");
        }

        setPosition(
          clamp(calcPosition(startPos.current, dx, dy, axis), elementSize, axis)
        );
      };

      // Called when the user releases — finalize position and clean up
      const onUp = (ev: PointerEvent) => {
        (ev.target as Element)?.releasePointerCapture?.(ev.pointerId);
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.body.classList.remove("is-dragging");
        listeners.current = null;

        if (isDragging.current) {
          const { dx, dy } = delta(ev);
          const final = clamp(
            calcPosition(startPos.current, dx, dy, axis),
            elementSize,
            axis
          );
          setPosition(final);
          storage.set(storageKey, final, "local");
        }

        isDragging.current = false;
      };

      // Store refs and register global listeners
      listeners.current = { move: onMove, up: onUp };
      (e.target as Element).setPointerCapture(e.pointerId);
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
    },
    [position, axis, threshold, elementSize, storageKey]
  );

  // Safety net: remove listeners if the component unmounts during a drag
  useEffect(() => {
    return () => {
      if (listeners.current) {
        document.removeEventListener("pointermove", listeners.current.move);
        document.removeEventListener("pointerup", listeners.current.up);
      }
      document.body.classList.remove("is-dragging");
    };
  }, []);

  // Keep the element on screen when the browser window is resized
  useEffect(() => {
    const onResize = () => setPosition((p) => clamp(p, elementSize, axis));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [elementSize, axis]);

  return {
    /** Current position — use as `style={{ right: position.x, bottom: position.y }}` */
    position,
    /** True after a drag occurred — check in onClick to skip click handling after a drag */
    didDrag,
    /** Attach to the drag handle element's onPointerDown */
    onPointerDown,
  };
}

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
  /** Default position (x = CSS `right`, y = CSS `bottom`) */
  defaultPosition: Position;
  /** Constrain movement axis. Default: "both" */
  axis?: Axis;
  /** Minimum pixels moved before a drag starts (prevents accidental drags on click). Default: 5 */
  threshold?: number;
  /** Size of the draggable element in px — used for viewport clamping. Default: 45 */
  elementSize?: number;
}

const DEFAULT_THRESHOLD = 5;
const DEFAULT_ELEMENT_SIZE = 45;

function clamp(pos: Position, elementSize: number, axis: Axis): Position {
  if (typeof window === "undefined") return pos;
  const maxX = window.innerWidth - elementSize;
  const maxY = window.innerHeight - elementSize;
  return {
    x: axis === "vertical" ? pos.x : Math.max(0, Math.min(pos.x, maxX)),
    y: axis === "horizontal" ? pos.y : Math.max(0, Math.min(pos.y, maxY)),
  };
}

export function useDraggable({
  storageKey,
  defaultPosition,
  axis = "both",
  threshold = DEFAULT_THRESHOLD,
  elementSize = DEFAULT_ELEMENT_SIZE,
}: UseDraggableOptions) {
  const [position, setPosition] = useState<Position>(defaultPosition);

  const isDragging = useRef(false);
  const didDrag = useRef(false);
  const startMouse = useRef({ x: 0, y: 0 });
  const startPos = useRef<Position>(defaultPosition);

  // Restore saved position before first paint — only re-run when storageKey changes
  useLayoutEffect(() => {
    const saved = storage.get<unknown>(storageKey, "local");
    if (saved && typeof saved === "object" && "x" in saved && "y" in saved) {
      const pos = saved as Position;
      if (!isNaN(pos.x) && !isNaN(pos.y)) {
        setPosition(clamp(pos, elementSize, axis));
      }
    } else {
      // Clear stale data from old format
      storage.set(storageKey, null, "local");
    }
  }, [storageKey]);

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      const dx = e.clientX - startMouse.current.x;
      const dy = e.clientY - startMouse.current.y;
      const distance =
        axis === "vertical"
          ? Math.abs(dy)
          : axis === "horizontal"
            ? Math.abs(dx)
            : Math.abs(dx) + Math.abs(dy);

      if (!isDragging.current) {
        if (distance < threshold) return;
        isDragging.current = true;
        didDrag.current = true;
        document.body.classList.add("is-dragging");
      }

      const next = clamp(
        {
          x: axis === "vertical" ? startPos.current.x : startPos.current.x - dx,
          y:
            axis === "horizontal"
              ? startPos.current.y
              : startPos.current.y - dy,
        },
        elementSize,
        axis
      );
      setPosition(next);
    },
    [axis, threshold, elementSize]
  );

  const onPointerUp = useCallback(
    (e: PointerEvent) => {
      (e.target as Element)?.releasePointerCapture?.(e.pointerId);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerup", onPointerUp);
      document.body.classList.remove("is-dragging");

      if (isDragging.current) {
        const dx = e.clientX - startMouse.current.x;
        const dy = e.clientY - startMouse.current.y;
        const final = clamp(
          {
            x:
              axis === "vertical"
                ? startPos.current.x
                : startPos.current.x - dx,
            y:
              axis === "horizontal"
                ? startPos.current.y
                : startPos.current.y - dy,
          },
          elementSize,
          axis
        );
        setPosition(final);
        storage.set(storageKey, final, "local");
      }

      isDragging.current = false;
    },
    [storageKey, axis, elementSize, onPointerMove]
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      didDrag.current = false;
      isDragging.current = false;
      startMouse.current = { x: e.clientX, y: e.clientY };
      startPos.current = position;

      (e.target as Element).setPointerCapture(e.pointerId);
      document.addEventListener("pointermove", onPointerMove);
      document.addEventListener("pointerup", onPointerUp);
    },
    [position, onPointerMove, onPointerUp]
  );

  // Clean up listeners if component unmounts mid-drag
  useEffect(() => {
    return () => {
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerup", onPointerUp);
      document.body.classList.remove("is-dragging");
    };
  }, [onPointerMove, onPointerUp]);

  // Re-clamp on window resize
  useEffect(() => {
    const handleResize = () => setPosition((p) => clamp(p, elementSize, axis));
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [elementSize, axis]);

  return {
    /** Current position — use as inline style `{ right: position.x, bottom: position.y }` */
    position,
    /** Ref that is `true` after a drag occurred — check in onClick to distinguish drag from click */
    didDrag,
    /** Spread onto the drag handle element */
    onPointerDown,
  };
}

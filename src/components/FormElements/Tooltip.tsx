"use client";
import { createPortal } from "react-dom";
import React, { ReactNode, useState, useRef } from "react";

export interface TooltipProps {
  content: string | ReactNode;
  children: ReactNode;
  placement?: "top" | "bottom" | "left" | "right";
  disabled?: boolean;
}

interface TooltipCoords {
  top: number;
  left: number;
  transform: string;
}

const GAP = 8;

function getCoords(rect: DOMRect, placement: string): TooltipCoords {
  switch (placement) {
    case "bottom":
      return {
        top: rect.bottom + GAP,
        left: rect.left + rect.width / 2,
        transform: "translateX(-50%)",
      };
    case "left":
      return {
        top: rect.top + rect.height / 2,
        left: rect.left - GAP,
        transform: "translate(-100%, -50%)",
      };
    case "right":
      return {
        top: rect.top + rect.height / 2,
        left: rect.right + GAP,
        transform: "translateY(-50%)",
      };
    case "top":
    default:
      return {
        top: rect.top - GAP,
        left: rect.left + rect.width / 2,
        transform: "translate(-50%, -100%)",
      };
  }
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  placement = "top",
  disabled = false,
}) => {
  const [coords, setCoords] = useState<TooltipCoords | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipId = useRef(
    `tooltip-${Math.random().toString(36).substr(2, 9)}`
  );

  const showTooltip = () => {
    if (!disabled && content && containerRef.current) {
      setCoords(
        getCoords(containerRef.current.getBoundingClientRect(), placement)
      );
    }
  };

  const hideTooltip = () => setCoords(null);

  if (disabled || !content) {
    return <>{children}</>;
  }

  const isVisible = coords !== null;

  return (
    <div
      ref={containerRef}
      className="custom-tooltip"
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
      onFocus={showTooltip}
      onBlur={hideTooltip}
    >
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child as React.ReactElement<any>, {
            "aria-describedby": isVisible ? tooltipId.current : undefined,
          });
        }
        return child;
      })}

      {isVisible &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            id={tooltipId.current}
            role="tooltip"
            className="custom-tooltip__content"
            style={{
              position: "fixed",
              top: coords!.top,
              left: coords!.left,
              transform: coords!.transform,
              zIndex: 9999,
            }}
            aria-hidden={false}
          >
            <div className="custom-tooltip__text">{content}</div>
            <div
              className={`custom-tooltip__arrow custom-tooltip__arrow__${placement}`}
            />
          </div>,
          document.body
        )}
    </div>
  );
};

"use client";

import React from "react";
import TenantLogo from "@components/TenantLogo";
import { Button } from "@components/FormElements";

interface LoadingProps {
  description?: string;
  size?: "regular" | "fullscreen" | "bar";
  onClose?: () => void;
  isCloseable?: boolean;
  showLogo?: boolean;
  textColor?: "light" | "dark";
  customBtn?: React.ReactNode;
}

export const Loading: React.FC<LoadingProps> = ({
  size = "regular",
  description = "Loading",
  onClose,
  isCloseable = false,
  textColor = "dark",
  showLogo = false,
  customBtn,
}) => {
  if (size === "bar") {
    return <div className="loading_bar" aria-hidden="true" />;
  }

  const containerClasses = [
    "loading_container",
    size === "fullscreen" ? "loading_fullscreen" : "",
  ].join(" ");

  return (
    <div id="loading">
      <div className={containerClasses}>
        <div className={"loading_content"}>
          {showLogo && (
            <div className={"logo_container"}>
              <TenantLogo
                variant="compact"
                width={80}
                height={80}
                className={"logo"}
              />
            </div>
          )}

          <div className={"spinner"}>
            <div className={"spinner_ring"}></div>
            <div className={"spinner_ring"}></div>
            <div className={"spinner_ring"}></div>
          </div>

          <div
            className={`message text-fade ${textColor === "light" ? "text-light" : ""}`}
          >
            <h3>{description || "Loading..."}</h3>
          </div>

          {isCloseable && !customBtn && (
            <Button
              onClick={onClose}
              className="btn-outline-ghost btn-sm btn-rounded"
              style={{ marginTop: "1rem" }}
              label="Cancel"
            />
          )}

          {customBtn && customBtn}
        </div>
      </div>
    </div>
  );
};

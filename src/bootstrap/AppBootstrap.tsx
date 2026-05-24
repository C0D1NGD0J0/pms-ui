"use client";
import React, { useMemo } from "react";
import { Loading } from "@components/Loading";

import { AppBootstrapProps } from "./types";

const DefaultFallback = () => (
  <Loading size="fullscreen" description="Initializing application..." />
);

export const AppBootstrap: React.FC<AppBootstrapProps> = ({
  children,
  initializerStates = [],
  fallback = <DefaultFallback />,
}) => {
  // memoize sorting only when states actually change
  const sortedStates = useMemo(
    () =>
      initializerStates.sort((a, b) => (a.priority || 0) - (b.priority || 0)),
    [initializerStates]
  );

  // check if all initializers are ready
  const isAppReady = sortedStates.every((state) => state.isReady);
  const isAnyLoading = sortedStates.some((state) => state.isLoading);


  if (!isAppReady || isAnyLoading) {
    return fallback;
  }

  return <>{children}</>;
};

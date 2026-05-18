"use client";
import React, { useEffect } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { useTenantBrand } from "@theme/theme.config";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";

import { AppBootstrap } from "./AppBootstrap";

interface ClientBootstrapProps {
  children: React.ReactNode;
  enableDebug?: boolean;
}

export const ClientBootstrap: React.FC<ClientBootstrapProps> = ({
  children,
  enableDebug = false,
}) => {
  const { client } = useAuth();
  const loadTenantBrand = useTenantBrand();
  const isBusy = useIsFetching() + useIsMutating() > 0;

  useEffect(() => {
    if (client?.cuid) {
      loadTenantBrand(client.cuid);
    }
  }, [client?.cuid, loadTenantBrand]);

  return (
    <>
      {isBusy && <Loading size="bar" />}
      <AppBootstrap initializerStates={[]} enableDebug={enableDebug}>
        {children}
      </AppBootstrap>
    </>
  );
};

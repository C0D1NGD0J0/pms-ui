"use client";
import React, { useEffect } from "react";
import { useAuth } from "@store/auth.store";
import { useTenantBrand } from "@theme/theme.config";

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

  useEffect(() => {
    if (client?.cuid) {
      loadTenantBrand(client.cuid);
    }
  }, [client?.cuid, loadTenantBrand]);

  return (
    <AppBootstrap initializerStates={[]} enableDebug={enableDebug}>
      {children}
    </AppBootstrap>
  );
};

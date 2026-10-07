"use client";
import React from "react";
import { PROFILE_COMPLETION_KEYS } from "@utils/constants";
import { globalQueryErrorHandler } from "@utils/errorHandler";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import {
  QueryClientProvider,
  MutationCache,
  QueryClient,
} from "@tanstack/react-query";

const RectQueryProvider = ({ children }: { children: React.ReactNode }) => {
  const [queryClient] = React.useState(() => {
    const client: QueryClient = new QueryClient({
      // Almost every setup-checklist step (add a property/unit, invite someone,
      // create a lease, update the profile, set up payments…) is a mutation, so
      // mark the checklist stale after any successful one. It only refetches
      // while the widget is mounted, so this is at most one small request.
      mutationCache: new MutationCache({
        onSuccess: () => {
          void client.invalidateQueries({
            queryKey: PROFILE_COMPLETION_KEYS.all,
          });
        },
      }),
      defaultOptions: {
        queries: {
          refetchOnWindowFocus: false,
          refetchOnReconnect: true,
          refetchOnMount: false,
          retry: false,
          staleTime: 2 * 60 * 1000, // 2 minutes
        },
        mutations: {
          onError: globalQueryErrorHandler,
        },
      },
    });
    return client;
  });

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
};

export { RectQueryProvider };

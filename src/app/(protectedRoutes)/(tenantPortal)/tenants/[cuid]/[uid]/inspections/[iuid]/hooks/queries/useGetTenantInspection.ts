import { useCallback } from "react";
import { useEvent } from "@hooks/event/useEvent";
import { inspectionService } from "@services/inspection";
import { EventTypes } from "@services/events/eventSystem";
import { useQueryClient, useQuery } from "@tanstack/react-query";

export const useGetTenantInspection = (cuid: string, iuid: string) => {
  const queryClient = useQueryClient();

  useEvent(
    EventTypes.INSPECTION_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ["inspection", cuid, iuid] });
      queryClient.invalidateQueries({
        queryKey: ["tenant-inspections", cuid],
      });
    }, [queryClient, cuid, iuid])
  );

  return useQuery({
    queryKey: ["inspection", cuid, iuid],
    queryFn: async () => {
      const res = await inspectionService.getInspection(cuid, iuid);
      const payload = (res as any).data?.data ?? (res as any).data ?? res;
      return payload ?? null;
    },
    enabled: !!cuid && !!iuid,
    // The requester gets an `inspection` resource-event when the report is ready; anyone
    // else (or a requester whose page was closed) picks it up when the cache refetches on mount.
    refetchOnMount: true,
  });
};

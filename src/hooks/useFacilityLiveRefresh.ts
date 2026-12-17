import { useCallback } from "react";
import { useEvent } from "@hooks/event/useEvent";
import { useQueryClient } from "@tanstack/react-query";
import { EventTypes } from "@services/events/eventSystem";

/**
 * Every balance change on the server sends a `facility` SSE refresh. Mounted once at the app
 * root, so one event refetches each open facility query once.
 */
export function useFacilityLiveRefresh() {
  const queryClient = useQueryClient();
  useEvent(
    EventTypes.FACILITY_UPDATED,
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ["facility"] });
    }, [queryClient])
  );
}

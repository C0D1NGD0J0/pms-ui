import React from "react";
import { FACILITY_QUERY_KEYS } from "@utils/constants";
import { renderHook, act } from "@testing-library/react";
import { EventTypes, events } from "@services/events/eventSystem";
import { useFacilityLiveRefresh } from "@hooks/useFacilityLiveRefresh";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

describe("useFacilityLiveRefresh", () => {
  it("marks every facility query stale once per event, and nothing else", () => {
    const client = new QueryClient();
    const wallet = FACILITY_QUERY_KEYS.getWalletAccount("C1", { luid: "L1" });
    client.setQueryData(wallet, { balanceInCents: 0 });
    client.setQueryData(FACILITY_QUERY_KEYS.getClientSummary("C1"), {});
    client.setQueryData(["/payments/C1"], {});
    const invalidate = jest.spyOn(client, "invalidateQueries");

    renderHook(() => useFacilityLiveRefresh(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    act(() => events.publish(EventTypes.FACILITY_UPDATED, null));

    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(client.getQueryState(wallet)?.isInvalidated).toBe(true);
    expect(
      client.getQueryState(FACILITY_QUERY_KEYS.getClientSummary("C1"))
        ?.isInvalidated
    ).toBe(true);
    expect(client.getQueryState(["/payments/C1"])?.isInvalidated).toBe(false);
  });
});

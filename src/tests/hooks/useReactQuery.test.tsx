import React from "react";
import { RectQueryProvider } from "@hooks/useReactQuery";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useQueryClient, useMutation } from "@tanstack/react-query";

jest.mock("@tanstack/react-query-devtools", () => ({
  ReactQueryDevtools: () => null,
}));

describe("RectQueryProvider", () => {
  it("marks the setup checklist stale after any successful mutation", async () => {
    const { result } = renderHook(
      () => ({
        client: useQueryClient(),
        mutation: useMutation({ mutationFn: async () => "ok" }),
      }),
      {
        wrapper: ({ children }) => (
          <RectQueryProvider>{children}</RectQueryProvider>
        ),
      }
    );
    const invalidate = jest.spyOn(result.current.client, "invalidateQueries");

    await act(async () => {
      await result.current.mutation.mutateAsync();
    });

    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: ["profile-completion"],
      })
    );
  });
});

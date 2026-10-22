import React from "react";
import { propertyService } from "@services/property";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { usePropertyCreateForm } from "@app/(protectedRoutes)/properties/[cuid]/hooks/forms/usePropertyCreateForm";

const mockPush = jest.fn();
const mockOpenNotification = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock("@store/index", () => ({
  useAuth: () => ({ client: { cuid: "client-123" } }),
}));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));
jest.mock("@services/property", () => ({
  propertyService: { createProperty: jest.fn() },
}));

const mockCreateProperty = propertyService.createProperty as jest.Mock;

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider
    client={
      new QueryClient({ defaultOptions: { mutations: { retry: false } } })
    }
  >
    {children}
  </QueryClientProvider>
);

describe("usePropertyCreateForm", () => {
  beforeEach(() => jest.clearAllMocks());

  it("redirects to the new property's detail page (not edit) on success", async () => {
    mockCreateProperty.mockResolvedValue({ data: { data: { pid: "NEWPID" } } });
    const { result } = renderHook(() => usePropertyCreateForm(), { wrapper });

    await act(() => result.current.handleSubmit({ name: "Kensington" } as any));

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith("/properties/client-123/NEWPID")
    );
    expect(mockPush).not.toHaveBeenCalledWith(expect.stringContaining("/edit"));
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "success",
      "Property Created",
      expect.any(String)
    );
  });

  it("injects the active client's cuid into the payload", async () => {
    mockCreateProperty.mockResolvedValue({ data: { data: { pid: "P1" } } });
    const { result } = renderHook(() => usePropertyCreateForm(), { wrapper });

    await act(() => result.current.handleSubmit({ name: "X" } as any));

    expect(mockCreateProperty).toHaveBeenCalledWith(
      "client-123",
      expect.objectContaining({ name: "X", cuid: "client-123" })
    );
  });

  it("falls back to the properties list when no pid is returned", async () => {
    mockCreateProperty.mockResolvedValue({ data: { data: {} } });
    const { result } = renderHook(() => usePropertyCreateForm(), { wrapper });

    await act(() => result.current.handleSubmit({} as any));

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith("/properties/client-123")
    );
  });

  it("shows an error toast and does not navigate on failure", async () => {
    mockCreateProperty.mockRejectedValue({
      response: { data: { message: "Address already exists" } },
    });
    const { result } = renderHook(() => usePropertyCreateForm(), { wrapper });

    await act(() => result.current.handleSubmit({} as any));

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "Property Creation Failed",
        expect.any(String)
      )
    );
    expect(mockPush).not.toHaveBeenCalled();
  });
});

describe("usePropertyCreateForm — response shape", () => {
  it("reads the pid from the saved property returned as `data`", async () => {
    mockCreateProperty.mockResolvedValue({
      success: true,
      data: { pid: "SAVEDPID", images: [] },
    });
    const { result } = renderHook(() => usePropertyCreateForm(), { wrapper });

    await act(() => result.current.handleSubmit({ name: "X" } as any));

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith("/properties/client-123/SAVEDPID")
    );
  });
});

import { renderHook } from "@testing-library/react";
import { useCardReturnHandler } from "@hooks/useCardPayment";

let mockSearch = "";
const mockReplace = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => new URLSearchParams(mockSearch),
}));
const mockOpenNotification = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));
jest.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
const mockMutate = jest.fn();
jest.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({}),
  useMutation: () => ({ mutate: mockMutate }),
}));

const run = (search: string, pytuid?: string) => {
  mockSearch = search;
  const onReturn = jest.fn();
  renderHook(() =>
    useCardReturnHandler({ cuid: "C1", pytuid, returnPath: "/back", onReturn })
  );
  return onReturn;
};

describe("useCardReturnHandler", () => {
  beforeEach(() => jest.clearAllMocks());

  it("confirms a Paystack return for the charge it came back with", () => {
    const onReturn = run("reference=psk-1&trxref=psk-1&pytuid=PY9&tab=x");

    expect(mockMutate).toHaveBeenCalledWith({
      pytuid: "PY9",
      reference: "psk-1",
    });
    expect(onReturn).toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith("/back?tab=x", { scroll: false });
  });

  it("prefers the page's own charge", () => {
    run("reference=psk-1", "PY1");
    expect(mockMutate).toHaveBeenCalledWith({
      pytuid: "PY1",
      reference: "psk-1",
    });
  });

  it("tells the tenant a Stripe payment is processing, or that they cancelled", () => {
    run("payment_success=true");
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "success",
      "Payment submitted",
      expect.any(String)
    );

    run("payment_cancelled=true");
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "info",
      "Payment cancelled",
      expect.any(String)
    );
    expect(mockReplace).toHaveBeenLastCalledWith("/back", { scroll: false });
  });

  it("does nothing on a normal visit", () => {
    const onReturn = run("tab=details");
    expect(onReturn).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

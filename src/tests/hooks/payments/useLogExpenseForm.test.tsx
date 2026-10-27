import React from "react";
import { expenseService } from "@services/expense";
import { renderHook, waitFor, act } from "@testing-library/react";
import { logExpenseSchema } from "@validations/expense.validations";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useLogExpenseForm } from "@app/(protectedRoutes)/payments/[cuid]/hooks/useLogExpenseForm";

jest.mock("@services/expense", () => ({
  expenseService: { createExpense: jest.fn(), attachReceipt: jest.fn() },
}));

const mockOpenNotification = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: mockOpenNotification }),
}));

const mockedExpenseService = expenseService as jest.Mocked<
  typeof expenseService
>;

const CUID = "C1";
const PID = "PROPERTYPID1";

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return Wrapper;
};

describe("useLogExpenseForm", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedExpenseService.createExpense.mockResolvedValue({
      success: true,
      data: {} as any,
    });
  });

  it("sends the property's pid, never a Mongo _id field", async () => {
    const { result } = renderHook(() => useLogExpenseForm(CUID), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.form.setValues({
        pid: PID,
        category: "utilities",
        date: "2026-05-01",
        amount: 12.5,
        description: "Water bill",
        paymentMethod: "cash",
      });
    });
    act(() => {
      result.current.handleSubmit({
        preventDefault: jest.fn(),
      } as unknown as React.FormEvent);
    });

    await waitFor(() =>
      expect(mockedExpenseService.createExpense).toHaveBeenCalled()
    );
    const [cuid, payload] = mockedExpenseService.createExpense.mock.calls[0];
    expect(cuid).toBe(CUID);
    expect(payload).toMatchObject({ pid: PID, amount: 1250 });
    expect(payload).not.toHaveProperty("propertyId");
  });

  const submitWithReceipt = async (receipt: File) => {
    mockedExpenseService.createExpense.mockResolvedValue({
      success: true,
      data: { expuid: "EXP001" } as any,
    });
    const { result } = renderHook(() => useLogExpenseForm(CUID), {
      wrapper: createWrapper(),
    });
    act(() => {
      result.current.form.setValues({
        pid: PID,
        category: "utilities",
        date: "2026-05-01",
        amount: 12.5,
        description: "Water bill",
        paymentMethod: "cash",
      });
      result.current.setReceiptFile(receipt);
    });
    act(() => {
      result.current.handleSubmit({
        preventDefault: jest.fn(),
      } as unknown as React.FormEvent);
    });
  };

  it("uploads the chosen receipt to the newly created expense", async () => {
    const receipt = new File(["%PDF"], "bill.pdf", { type: "application/pdf" });
    mockedExpenseService.attachReceipt.mockResolvedValue({
      success: true,
      message: "Receipt uploaded",
    });

    await submitWithReceipt(receipt);

    await waitFor(() =>
      expect(mockedExpenseService.attachReceipt).toHaveBeenCalledWith(
        CUID,
        "EXP001",
        receipt
      )
    );
    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "success",
        "Expense Logged",
        expect.any(String)
      )
    );
  });

  it("keeps the expense and warns when only the receipt upload fails", async () => {
    mockedExpenseService.attachReceipt.mockRejectedValue(new Error("S3 down"));

    await submitWithReceipt(new File(["x"], "bill.png", { type: "image/png" }));

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "warning",
        "Expense Logged Without Receipt",
        expect.stringContaining("Attach it from the expense's page")
      )
    );
  });

  it("skips the upload when no receipt was chosen", async () => {
    const { result } = renderHook(() => useLogExpenseForm(CUID), {
      wrapper: createWrapper(),
    });
    act(() => {
      result.current.form.setValues({
        pid: PID,
        category: "utilities",
        date: "2026-05-01",
        amount: 12.5,
        description: "Water bill",
        paymentMethod: "cash",
      });
    });
    act(() => {
      result.current.handleSubmit({
        preventDefault: jest.fn(),
      } as unknown as React.FormEvent);
    });

    await waitFor(() =>
      expect(mockedExpenseService.createExpense).toHaveBeenCalled()
    );
    expect(mockedExpenseService.attachReceipt).not.toHaveBeenCalled();
  });
});

describe("logExpenseSchema", () => {
  it("requires a property pid", () => {
    const result = logExpenseSchema.safeParse({
      pid: "",
      category: "utilities",
      date: "2026-05-01",
      amount: 10,
      description: "Water bill",
      paymentMethod: "cash",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(["pid"]);
    }
  });
});

import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));

jest.mock("@services/maintenance", () => ({
  maintenanceService: {
    getRequest: jest.fn(),
    scanInvoice: jest.fn(),
  },
}));

import { useWorkOrderForm } from "@components/ServiceRequest/useWorkOrderForm";

// ── Fixtures ──────────────────────────────────────────────────────────────────

const CUID = "cuid-1";
const MRUID = "MR-TEST01";
const mockOnSubmit = jest.fn().mockResolvedValue(undefined);

const rejectedWO = {
  status: "rejected" as const,
  submittedBy: "vendor-1",
  submittedAt: "2026-04-01T10:00:00Z",
  scope: "Replace all outlet covers in kitchen",
  estimatedCostInCents: 420000,
  notes: "Parts are on order",
  lineItems: [
    {
      description: "Labour",
      quantity: 2,
      unitPriceInCents: 15000,
      amountInCents: 30000,
    },
    {
      description: "Materials",
      quantity: 1,
      unitPriceInCents: 12000,
      amountInCents: 12000,
    },
  ],
};

const rejectedWOWithObjectScope = {
  ...rejectedWO,
  scope: { text: "Plain text scope", html: "<p>HTML scope</p>" },
};

// ── Wrapper ───────────────────────────────────────────────────────────────────

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
  Wrapper.displayName = "QueryWrapper";
  return Wrapper;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("useWorkOrderForm", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("default state — no initialWorkOrder", () => {
    it("initialises with empty form values", () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit),
        { wrapper: makeWrapper() }
      );

      expect(result.current.form.values.scope).toBe("");
      expect(result.current.form.values.estimatedCost).toBe("");
      expect(result.current.form.values.notes).toBe("");
      expect(result.current.form.values.scheduledDate).toBe("");
    });

    it("initialises with empty lineItems", () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit),
        { wrapper: makeWrapper() }
      );

      expect(result.current.lineItems.length).toBe(0);
    });
  });

  describe("pre-population from rejected workOrder", () => {
    it("pre-populates scope from string", () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit, rejectedWO),
        { wrapper: makeWrapper() }
      );

      expect(result.current.form.values.scope).toBe(
        "Replace all outlet covers in kitchen"
      );
    });

    it("pre-populates scope from object (uses html when available)", () => {
      const { result } = renderHook(
        () =>
          useWorkOrderForm(
            CUID,
            MRUID,
            mockOnSubmit,
            rejectedWOWithObjectScope
          ),
        { wrapper: makeWrapper() }
      );

      expect(result.current.form.values.scope).toBe("<p>HTML scope</p>");
    });

    it("pre-populates estimatedCost as dollar string", () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit, rejectedWO),
        { wrapper: makeWrapper() }
      );

      // 420000 cents → "4200"
      expect(result.current.form.values.estimatedCost).toBe("4200");
    });

    it("pre-populates notes", () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit, rejectedWO),
        { wrapper: makeWrapper() }
      );

      expect(result.current.form.values.notes).toBe("Parts are on order");
    });

    it("pre-populates lineItems from workOrder.lineItems", () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit, rejectedWO),
        { wrapper: makeWrapper() }
      );

      expect(result.current.lineItems.length).toBe(2);

      const first = result.current.lineItems[0];
      expect(first.description).toBe("Labour");
      expect(first.quantity).toBe(2);
      expect(first.unitPrice).toBe("150"); // 15000 / 100
      expect(first.amountInCents).toBe(30000);
    });
  });

  describe("pre-population from initialScheduledDate", () => {
    it("pre-populates scheduledDate from initialScheduledDate", () => {
      const { result } = renderHook(
        () =>
          useWorkOrderForm(
            CUID,
            MRUID,
            mockOnSubmit,
            rejectedWO,
            "2026-05-27T00:00:00.000Z"
          ),
        { wrapper: makeWrapper() }
      );

      expect(result.current.form.values.scheduledDate).toBe("2026-05-27");
    });

    it("leaves scheduledDate empty when initialScheduledDate is undefined", () => {
      const { result } = renderHook(
        () =>
          useWorkOrderForm(CUID, MRUID, mockOnSubmit, rejectedWO, undefined),
        { wrapper: makeWrapper() }
      );

      expect(result.current.form.values.scheduledDate).toBe("");
    });
  });

  describe("buildScheduledDate — UTC output", () => {
    it("onSubmit receives a UTC ISO 8601 datetime when date and time are both set", async () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit),
        { wrapper: makeWrapper() }
      );

      await act(async () => {
        result.current.form.setFieldValue(
          "scope",
          "Fix the outlet in kitchen near stove"
        );
        result.current.form.setFieldValue("estimatedCost", "100");
        result.current.form.setFieldValue("scheduledDate", "2026-06-15");
        result.current.form.setFieldValue("scheduledTime", "14:00");
      });

      await act(async () => {
        await result.current.handleSubmit();
      });

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      const callArg = mockOnSubmit.mock.calls[0][0];
      expect(callArg.scheduledDate).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
    });

    it("onSubmit receives undefined scheduledDate when only date is set (no time)", async () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit),
        { wrapper: makeWrapper() }
      );

      await act(async () => {
        result.current.form.setFieldValue(
          "scope",
          "Fix the outlet in kitchen near stove"
        );
        result.current.form.setFieldValue("estimatedCost", "100");
        result.current.form.setFieldValue("scheduledDate", "2026-06-15");
        // scheduledTime intentionally left empty
      });

      await act(async () => {
        await result.current.handleSubmit();
      });

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      const callArg = mockOnSubmit.mock.calls[0][0];
      expect(callArg.scheduledDate).toBeUndefined();
    });
  });

  describe("lineItem CRUD", () => {
    it("addLineItem appends a blank line item", () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit),
        { wrapper: makeWrapper() }
      );

      act(() => {
        result.current.addLineItem();
      });

      expect(result.current.lineItems.length).toBe(1);
      expect(result.current.lineItems[0].description).toBe("");
      expect(result.current.lineItems[0].quantity).toBe(1);
    });

    it("removeLineItem removes by index", () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit, rejectedWO),
        { wrapper: makeWrapper() }
      );

      // rejectedWO has 2 line items — remove the first (Labour)
      act(() => {
        result.current.removeLineItem(0);
      });

      expect(result.current.lineItems.length).toBe(1);
      expect(result.current.lineItems[0].description).toBe("Materials");
    });

    it("updateLineItem recalculates amountInCents", () => {
      const { result } = renderHook(
        () => useWorkOrderForm(CUID, MRUID, mockOnSubmit),
        { wrapper: makeWrapper() }
      );

      act(() => {
        result.current.addLineItem();
      });

      act(() => {
        result.current.updateLineItem(0, "quantity", "3");
        result.current.updateLineItem(0, "unitPrice", "50");
      });

      // 3 × $50 = $150 = 15000 cents
      expect(result.current.lineItems[0].amountInCents).toBe(15000);
    });
  });
});

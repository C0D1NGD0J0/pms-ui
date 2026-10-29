import { useCallback } from "react";
import { UseFormReturnType } from "@mantine/form";
import { dollarsToCents, centsToDollars } from "@utils/currencyMapper";
import type { LineItemFormValue } from "@validations/maintenanceRequest.validations";

type FormWithLineItems = { lineItems: LineItemFormValue[] };

function recalcTotal(lineItems: LineItemFormValue[]): string {
  const cents = lineItems.reduce((sum, l) => sum + l.amountInCents, 0);
  return cents > 0 ? centsToDollars(cents) : "";
}

export function useLineItems<T extends FormWithLineItems>(
  form: UseFormReturnType<T>,
  totalField: string
) {
  const addLineItem = useCallback(() => {
    form.insertListItem("lineItems", {
      description: "",
      quantity: 1,
      unitPrice: "",
      amountInCents: 0,
    });
  }, [form]);

  const removeLineItem = useCallback(
    (idx: number) => {
      form.setValues((prev) => {
        const lineItems = (prev.lineItems ?? []).filter((_, i) => i !== idx);
        return {
          ...prev,
          lineItems,
          [totalField]: recalcTotal(lineItems),
        } as T;
      });
    },
    [form, totalField]
  );

  const updateLineItem = useCallback(
    (idx: number, field: string, value: string) => {
      form.setValues((prev) => {
        const lineItems = (prev.lineItems ?? []).map((item, i) => {
          if (i !== idx) return item;
          const updated = {
            ...item,
            [field]: field === "quantity" ? parseFloat(value) || 1 : value,
          };
          const qty =
            field === "quantity" ? parseFloat(value) || 1 : item.quantity;
          const priceDollars =
            field === "unitPrice"
              ? parseFloat(value) || 0
              : parseFloat(item.unitPrice || "0") || 0;
          updated.amountInCents = dollarsToCents(qty * priceDollars);
          return updated;
        });
        return {
          ...prev,
          lineItems,
          [totalField]: recalcTotal(lineItems),
        } as T;
      });
    },
    [form, totalField]
  );

  const lineItemsTotal = form.values.lineItems.reduce(
    (sum, l) => sum + l.amountInCents,
    0
  );

  return { addLineItem, removeLineItem, updateLineItem, lineItemsTotal };
}

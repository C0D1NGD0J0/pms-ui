import { useState, useMemo } from "react";

interface UseFormattedInputProps<T> {
  value: T | undefined | null;
  onChange: (value: T) => void;
  formatForDisplay: (value: T | undefined | null) => string;
  parseFromInput: (input: string) => T;
  validateInput?: (input: string) => boolean;
}

interface UseFormattedInputReturn {
  displayValue: string;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleBlur: (e: React.FocusEvent<HTMLInputElement>) => void;
  handleFocus: (e: React.FocusEvent<HTMLInputElement>) => void;
}

/**
 * Generic hook for formatted inputs (currency, phone, SSN, etc.)
 * Manages local editing state and handles format/parse conversions
 *
 * @example Currency Input
 * const rentAmount = useFormattedInput({
 *   value: leaseForm.values.fees.rentAmount,  // 180000 (cents)
 *   onChange: (cents) => leaseForm.setFieldValue("fees.rentAmount", cents),
 *   formatForDisplay: (cents) => centsToDollars(cents),  // 180000 → "1800.00"
 *   parseFromInput: (str) => dollarsToCents(str),  // "1800" → 180000
 *   validateInput: (str) => /^\d*\.?\d{0,2}$/.test(str),
 * });
 *
 * @example Phone Input
 * const phone = useFormattedInput({
 *   value: form.values.phone,  // "1234567890"
 *   onChange: (val) => form.setFieldValue("phone", val),
 *   formatForDisplay: (val) => formatPhone(val),  // "(123) 456-7890"
 *   parseFromInput: (str) => str.replace(/\D/g, ""),
 *   validateInput: (str) => /^[\d\s()-]*$/.test(str),
 * });
 */
export function useFormattedInput<T>({
  value,
  onChange,
  formatForDisplay,
  parseFromInput,
  validateInput,
}: UseFormattedInputProps<T>): UseFormattedInputReturn {
  const [isEditing, setIsEditing] = useState(false);
  const [editingValue, setEditingValue] = useState("");

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleFocus = (_e: React.FocusEvent<HTMLInputElement>) => {
    // When user focuses input, load current value as editable string
    setIsEditing(true);
    setEditingValue(formatForDisplay(value));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;

    // Validate input if validator provided
    if (validateInput && !validateInput(input)) {
      return; // Don't update if invalid
    }

    // Update local editing state
    setEditingValue(input);
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleBlur = (_e: React.FocusEvent<HTMLInputElement>) => {
    // When user leaves input, parse and save to form
    const parsedValue = parseFromInput(editingValue);
    onChange(parsedValue);
    setIsEditing(false);
  };

  // Show raw editing value while editing, formatted value when not
  const displayValue = isEditing ? editingValue : formatForDisplay(value);

  return {
    displayValue,
    handleChange,
    handleBlur,
    handleFocus,
  };
}

// ── Currency formatting helpers ───────────────────────────────────────────────
// Reusable format/parse/validate for any currency input using useFormattedInput.
//
// Usage (dollars — form stores dollar value):
//   useFormattedInput({ ...currencyInputProps(leaseForm, "fees.rentAmount") })
//
// Usage (cents — form stores cents, display shows dollars):
//   useFormattedInput({ ...currencyInputPropsCents(form, "refundAmount") })

/** Format a dollar value with thousand separators: 4500 → "4,500.00" */
export const formatCurrencyDisplay = (
  val: number | undefined | null
): string => {
  const num = val ?? 0;
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/** Parse a formatted string back to a number, stripping commas: "4,500.00" → 4500 */
export const parseCurrencyInput = (str: string): number =>
  parseFloat(str.replace(/,/g, "")) || 0;

/** Allow digits, commas, and up to 2 decimal places */
export const validateCurrencyInput = (str: string): boolean =>
  str === "" || /^[\d,]*\.?\d{0,2}$/.test(str);

/** Format cents as dollars with thousand separators: 450000 → "4,500.00" */
export const formatCentsDisplay = (
  cents: number | undefined | null
): string => {
  return formatCurrencyDisplay((cents ?? 0) / 100);
};

/** Parse a dollar string to cents: "4,500.00" → 450000 */
export const parseCentsInput = (str: string): number =>
  Math.round(parseCurrencyInput(str) * 100);

/**
 * Pre-built props for useFormattedInput with dollar values.
 * Provides formatForDisplay, parseFromInput, and validateInput.
 */
export function useCurrencyInput(
  value: number | undefined | null,
  onChange: (dollars: number) => void
) {
  return useMemo(
    () => ({
      value: value ?? 0,
      onChange,
      formatForDisplay: formatCurrencyDisplay,
      parseFromInput: parseCurrencyInput,
      validateInput: validateCurrencyInput,
    }),
    [value, onChange]
  );
}

// ── General ───────────────────────────────────────────────────────────────────

/** Safe percentage: returns 0 when total is 0 to avoid division-by-zero. */
export const calcPercentage = (value: number, total: number): number =>
  total === 0 ? 0 : Math.round((value / total) * 100);

// ── Property / Unit metrics ───────────────────────────────────────────────────

export const calcOccupancyRate = (
  occupied: number,
  totalUnits: number
): number => calcPercentage(occupied, totalUnits);

export const calcVacancyRate = (vacant: number, totalUnits: number): number =>
  calcPercentage(vacant, totalUnits);

// ── Financial metrics ─────────────────────────────────────────────────────────

export const calcNetProfit = (income: number, expenses: number): number =>
  income - expenses;

/** Returns profit margin as a string formatted to 1 decimal place (e.g. "42.5"). */
export const calcProfitMargin = (
  netProfit: number,
  totalIncome: number
): string =>
  totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : "0.0";

/** Sum of base amount + processing fee, treating undefined as 0. */
export const calcPaymentAmount = (
  baseAmount?: number,
  processingFee?: number
): number => (baseAmount || 0) + (processingFee || 0);

export const calcCollectionRate = (
  collected: number,
  expected: number
): number => calcPercentage(collected, expected);

// ── Date / Lease metrics ──────────────────────────────────────────────────────

/** Lease duration in whole months between two dates. */
export const calcLeaseDurationMonths = (
  startDate?: Date | string,
  endDate?: Date | string
): number => {
  if (!startDate || !endDate) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate);
  return (
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth())
  );
};

// ── Chart helpers ─────────────────────────────────────────────────────────────

/** Generates evenly-distributed HSL colors for chart legends. */
export const generateLegendColors = (dataLength: number): string[] => {
  const colors: string[] = [];
  const hueStep = 360 / dataLength;
  for (let i = 0; i < dataLength; i++) {
    const hue = Math.round(i * hueStep);
    const saturation = 65 + (i % 3) * 10; // 65%, 75%, 85%
    const lightness = 45 + (i % 2) * 10; // 45%, 55%
    colors.push(`hsl(${hue}, ${saturation}%, ${lightness}%)`);
  }
  return colors;
};

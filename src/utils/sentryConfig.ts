/**
 * A Sentry sample rate from env, or `fallback` when it's unset or not between 0 and 1.
 * Defaults stay low so the free plan's trace and replay quota lasts the month.
 */
export const sampleRate = (value: string | undefined, fallback: number) => {
  const rate = Number(value);
  return value && rate >= 0 && rate <= 1 ? rate : fallback;
};

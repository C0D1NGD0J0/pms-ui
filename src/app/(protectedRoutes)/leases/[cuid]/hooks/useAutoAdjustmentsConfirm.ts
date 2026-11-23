import { useCallback, useState } from "react";

/**
 * Details the lease form changed on its own, keyed by what changed (e.g. "annualRent"). A null
 * value withdraws an entry that no longer applies, such as the annual rent after switching back
 * to monthly.
 */
export type AutoAdjustmentChanges = Record<string, string | null>;

/**
 * Asks the user to confirm details the form filled in for them before a save goes ahead. Shared
 * by lease create, edit and renewal so the rule lives in one place.
 */
export function useAutoAdjustmentsConfirm() {
  const [adjustments, setAdjustments] = useState<Record<string, string>>({});
  // Wrapped in an object: a bare function in state would be called by React as an updater
  const [pendingSave, setPendingSave] = useState<{
    proceed: () => void;
  } | null>(null);

  const recordAutoAdjustments = useCallback(
    (changes: AutoAdjustmentChanges) => {
      setAdjustments((previous) => {
        const next = { ...previous };
        for (const [key, message] of Object.entries(changes)) {
          if (message === null) delete next[key];
          else next[key] = message;
        }
        return next;
      });
    },
    []
  );

  const hasAdjustments = Object.keys(adjustments).length > 0;
  const confirmAutoAdjustments = useCallback(
    (proceed: () => void) => {
      if (!hasAdjustments) {
        proceed();
        return;
      }
      setPendingSave({ proceed });
    },
    [hasAdjustments]
  );

  const autoAdjustmentsConfirm = {
    isOpen: !!pendingSave,
    changes: Object.values(adjustments),
    onConfirm: () => {
      const save = pendingSave;
      setPendingSave(null);
      setAdjustments({});
      save?.proceed();
    },
    // Back to the form with everything as it was; the next save asks again
    onReview: () => setPendingSave(null),
  };

  return {
    recordAutoAdjustments,
    confirmAutoAdjustments,
    autoAdjustmentsConfirm,
  };
}

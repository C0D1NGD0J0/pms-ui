const pendingRequests = new Map<string, boolean>();

const storageKey = (formId: string) => `idmp:${formId}`;

export const getIdempotencyKey = (formId: string): string => {
  const key = storageKey(formId);
  const existing = sessionStorage.getItem(key);
  if (existing) return existing;
  const fresh = crypto.randomUUID();
  sessionStorage.setItem(key, fresh);
  return fresh;
};

export const resetIdempotencyKey = (formId: string): void => {
  sessionStorage.setItem(storageKey(formId), crypto.randomUUID());
};

export const isPending = (formId: string): boolean =>
  pendingRequests.get(formId) === true;

export const setPending = (formId: string, value: boolean): void => {
  pendingRequests.set(formId, value);
};

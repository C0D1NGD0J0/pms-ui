const idempotencyKeys = new Map<string, string>();
const pendingRequests = new Map<string, boolean>();

export const getIdempotencyKey = (formId: string): string => {
  if (!idempotencyKeys.has(formId)) {
    idempotencyKeys.set(formId, crypto.randomUUID());
  }
  return idempotencyKeys.get(formId)!;
};

export const resetIdempotencyKey = (formId: string): void => {
  idempotencyKeys.set(formId, crypto.randomUUID());
};

export const isPending = (formId: string): boolean =>
  pendingRequests.get(formId) === true;

export const setPending = (formId: string, value: boolean): void => {
  pendingRequests.set(formId, value);
};

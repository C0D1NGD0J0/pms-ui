import { storage } from "@utils/storage";

const key = (uid: string) => `bank_setup_pending_${uid}`;

export const bankSetupFlag = {
  set: (uid: string) => storage.set(key(uid), true, "local"),
  clear: (uid: string) => storage.remove(key(uid), "local"),
  isSet: (uid: string): boolean => storage.has(key(uid), "local"),
};

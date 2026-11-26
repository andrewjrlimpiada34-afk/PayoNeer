import type { DemoState } from "@/types/domain";

// The older unscoped key has no owner and cannot be assigned to an account.
export function accountDemoStorage(storage: Pick<Storage, "getItem" | "setItem">, accountId: string) {
  const key = `payoneer.demo.v1:${accountId}`;
  return {
    read() { return storage.getItem(key); },
    save(state: DemoState) { storage.setItem(key, JSON.stringify(state)); },
  };
}

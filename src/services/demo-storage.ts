import type { DemoState } from "@/types/domain";

export function clearLegacyDemoRecords(storage: Pick<Storage, "length" | "key" | "removeItem">) {
  for (let index = storage.length - 1; index >= 0; index--) {
    const key = storage.key(index);
    if (key === "payoneer.demo.v1" || key?.startsWith("payoneer.demo.v1:")) storage.removeItem(key);
  }
}

export function accountDemoStorage(storage: Pick<Storage, "getItem" | "setItem">, accountId: string) {
  const key = `payoneer.demo.v2:${accountId}`;
  return {
    read() { return storage.getItem(key); },
    save(state: DemoState) { storage.setItem(key, JSON.stringify(state)); },
  };
}

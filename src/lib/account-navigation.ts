import type { Account } from "@/types/appearance";

export function accountHome(account: Account | null) {
  return account?.roles.includes("admin") ? "/admin" : "/";
}

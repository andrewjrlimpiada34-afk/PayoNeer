import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApiError, currentAccount } from "@/lib/server/account";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminShell } from "@/features/admin/admin-shell";
import type { Account } from "@/types/appearance";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured();
  if (!configured) redirect("/sign-in?next=/admin");
  let account: Account | null = null;
  let accessError = "";
  if (configured) {
    try { account = await currentAccount(); }
    catch (error) {
      if (!(error instanceof ApiError)) throw error;
      accessError = error.message;
    }
    if (!accessError && !account) redirect("/sign-in?next=/admin");
    if (!accessError && !account?.roles.includes("admin")) accessError = "Your account does not have administrator access. Contact your system administrator if you need this role.";
  }
  if (accessError) return <main className="admin-access-denied"><h1>Administrator access required</h1><p>{accessError}</p><Link href="/settings" className="button button-secondary">Back to your account</Link></main>;
  return <AdminShell account={account} local={!configured}>{children}</AdminShell>;
}

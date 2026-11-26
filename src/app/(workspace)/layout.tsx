import type { ReactNode } from "react";
import { DemoProvider } from "@/components/demo-provider";
import { AppearanceProvider } from "@/components/appearance-provider";
import { AppShell } from "@/components/app-shell";
import { requireWorkspaceAccount } from "@/lib/server/workspace-access";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const account = await requireWorkspaceAccount();
  return <DemoProvider key={account.id} accountId={account.id} displayName={account.displayName}><AppearanceProvider configured><AppShell>{children}</AppShell></AppearanceProvider></DemoProvider>;
}

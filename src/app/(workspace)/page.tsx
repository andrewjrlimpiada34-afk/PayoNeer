import { Dashboard } from "@/features/workspace/dashboard";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/server/account";
import { accountHome } from "@/lib/account-navigation";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const account = await currentAccount();
  const { view } = await searchParams;
  if (accountHome(account) === "/admin" && view !== "student") redirect("/admin");
  return <Dashboard />;
}

import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/server/account";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CarouselManager } from "@/features/admin/carousel-manager";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";
export default async function CarouselManagementPage() {
  const local = !isSupabaseConfigured();
  if (!local) {
    const account = await currentAccount();
    if (!account) redirect("/sign-in?next=/admin/carousel");
    if (!account.roles.includes("admin")) return <EmptyState title="Administrator access required" description="Only an authorized system administrator can manage published carousel content." />;
  }
  return <CarouselManager local={local} />;
}

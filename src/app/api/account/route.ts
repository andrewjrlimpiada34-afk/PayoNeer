import { apiFailure, currentAccount } from "@/lib/server/account";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  try {
    return Response.json({ configured: isSupabaseConfigured(), account: await currentAccount() }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiFailure(error); }
}

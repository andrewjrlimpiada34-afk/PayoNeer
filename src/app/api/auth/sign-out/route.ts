import { apiFailure, ApiError, checkOrigin } from "@/lib/server/account";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    if (isSupabaseConfigured()) {
      const client = await createClient();
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) throw new ApiError("You could not be logged out. Please try again.", 503);
    }
    return Response.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiFailure(error); }
}

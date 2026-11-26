import { apiFailure, ApiError, checkOrigin, currentAccount } from "@/lib/server/account";
import { readAuthBody } from "@/lib/server/auth-request";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeAuthDestination } from "@/lib/auth-navigation";
import { accountHome } from "@/lib/account-navigation";

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    if (!isSupabaseConfigured()) throw new ApiError("Account access is unavailable until Supabase is configured.", 503);
    const body = await readAuthBody(request);
    if (typeof body.email !== "string" || !body.email.trim() || body.email.length > 254 || typeof body.password !== "string" || !body.password || body.password.length > 128) throw new ApiError("Enter your email address and password.", 400);
    const client = await createClient();
    const { error } = await client.auth.signInWithPassword({ email: body.email.trim(), password: body.password });
    if (error) throw new ApiError(error.status === 429 ? "Too many login attempts. Please try again later." : error.code === "email_not_confirmed" ? "Confirm your email address before logging in." : "We could not log you in. Check your email and password.", error.status === 429 ? 429 : 401);
    try {
      const account = await currentAccount();
      if (!account) throw new ApiError("Your login could not be verified. Please try again.", 401);
      if (!account.roles.length) throw new ApiError("Your account is awaiting a role assignment. Contact your administrator.", 403);
      const requested = safeAuthDestination(body.next);
      const adminPath = new URL(requested, "https://payoneer.invalid").pathname.startsWith("/admin");
      const destination = requested === "/" || (adminPath && !account.roles.includes("admin")) ? accountHome(account) : requested;
      return Response.json({ destination }, { headers: { "Cache-Control": "private, no-store" } });
    } catch (failure) {
      await client.auth.signOut({ scope: "local" });
      throw failure;
    }
  } catch (error) { return apiFailure(error); }
}

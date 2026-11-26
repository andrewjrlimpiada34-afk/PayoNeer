import { apiFailure, ApiError, checkOrigin, siteOrigin } from "@/lib/server/account";
import { readAuthBody } from "@/lib/server/auth-request";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { registrationMetadata, validateRegistration } from "@/lib/registration";

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    if (!isSupabaseConfigured()) throw new ApiError("Registration is unavailable until Supabase is configured.", 503);
    const input = validateRegistration(await readAuthBody(request));
    if (input.error) throw new ApiError(input.error, 400);
    const details = input.data!;
    const client = await createClient();
    const { data: ready, error: setupError } = await client.rpc("payoneer_registration_ready");
    if (setupError || ready !== true) throw new ApiError("Student registration is not available yet. Please contact your administrator.", 503);
    const { data, error } = await client.auth.signUp({
      email: details.email, password: details.password,
      options: { data: registrationMetadata(details), emailRedirectTo: `${siteOrigin(request)}/auth/callback` },
    });
    if (error) throw new ApiError(error.status === 429 ? "Too many registration attempts. Please try again later." : "Registration could not be completed. Check your details and try again. If you already have an account, use Log in.", error.status === 429 ? 429 : 400);
    return Response.json(data.session ? { destination: "/", requiresEmailConfirmation: false } : { requiresEmailConfirmation: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiFailure(error); }
}

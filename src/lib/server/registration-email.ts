import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { ApiError } from "./account";

export async function registrationEmailExists(email: string) {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new ApiError("Registration setup is incomplete. Please contact your administrator.", 503);
  // This client has no user cookies and is used only for the private lookup.
  const db = createClient(getSupabaseConfig().url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await db.rpc("payoneer_registration_email_exists", { p_email: email });
  if (error || typeof data !== "boolean") throw new ApiError("Registration is temporarily unavailable. Please try again later.", 503);
  return data;
}

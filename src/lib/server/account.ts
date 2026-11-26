import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Account, UserRole } from "@/types/appearance";

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function currentAccount(): Promise<Account | null> {
  if (!isSupabaseConfigured()) return null;
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return null;
  const [profileResult, rolesResult] = await Promise.all([
    client.from("payoneer_profiles").select("display_name,avatar_path,is_active").eq("id", user.id).maybeSingle(),
    client.from("payoneer_user_roles").select("role").eq("user_id", user.id).eq("active", true),
  ]);
  if (profileResult.error || rolesResult.error) throw new ApiError("Apply the PayoNeer appearance migration before connecting this account.", 503);
  if (profileResult.data?.is_active === false) throw new ApiError("This account is disabled. Contact your administrator.", 403);
  return {
    id: user.id,
    displayName: profileResult.data?.display_name || String(user.user_metadata?.display_name || "PayoNeer user").slice(0, 80),
    avatarPath: profileResult.data?.avatar_path ?? null,
    roles: (rolesResult.data ?? []).map((row) => row.role as UserRole),
  };
}

export async function requireAccount(admin = false) {
  if (!isSupabaseConfigured()) throw new ApiError("The live backend is not configured. Use the local preview instead.", 503);
  const account = await currentAccount();
  if (!account) throw new ApiError("Sign in to continue.", 401);
  if (admin && !account.roles.includes("admin")) throw new ApiError("Administrator access is required.", 403);
  return account;
}

export function siteOrigin(request: Request) {
  const requestUrl = new URL(request.url);
  // Host preserves 127.0.0.1 when Next normalizes request.url to localhost.
  // Never trust caller-supplied forwarded hosts for authorization.
  const authority = request.headers.get("host") || requestUrl.host;
  return new URL(process.env.PAYONEER_SITE_ORIGIN || `${requestUrl.protocol}//${authority}`).origin;
}

export function checkOrigin(request: Request) {
  if (request.headers.get("origin") !== siteOrigin(request)) throw new ApiError("This action must originate from this site.", 403);
}

export function apiFailure(error: unknown) {
  return Response.json({ error: error instanceof ApiError ? error.message : "The request could not be completed. Please try again." }, { status: error instanceof ApiError ? error.status : 500 });
}

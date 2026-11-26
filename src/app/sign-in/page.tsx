import { SignIn } from "@/features/account/sign-in";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ApiError, currentAccount } from "@/lib/server/account";
import { accountHome } from "@/lib/account-navigation";
import { safeAuthDestination } from "@/lib/auth-navigation";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Log in or Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; status?: string }> }) {
  const { next, status } = await searchParams;
  const destination = safeAuthDestination(next);
  const messages: Record<string, string> = {
    disabled: "This account is disabled. Contact your administrator.",
    pending: "Your account is awaiting a role assignment. Contact your administrator.",
    setup: "Account access is temporarily unavailable. Please try again later.",
    confirmation: "This confirmation link could not complete login. If your email is already confirmed, use Log in. Otherwise, open the latest confirmation link in the browser where you registered.",
  };
  let initialError = messages[status ?? ""] ?? "";
  let account;
  try { account = await currentAccount(); }
  catch (error) {
    if (!(error instanceof ApiError)) throw error;
    initialError = error.status === 403 ? messages.disabled : messages.setup;
  }
  if (account?.roles.length) redirect(destination === "/" ? accountHome(account) : destination);
  if (account && !account.roles.length) initialError = messages.pending;
  return <SignIn configured={isSupabaseConfigured()} next={destination} initialError={initialError} />;
}

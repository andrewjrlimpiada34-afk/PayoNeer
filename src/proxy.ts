import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import { isPublicAuthPage, safeAuthDestination } from "@/lib/auth-navigation";

export async function proxy(request: NextRequest) {
  const publicRequest = isPublicAuthPage(request.nextUrl.pathname) || request.nextUrl.pathname.startsWith("/api/");
  function loginRedirect() {
    const destination = request.nextUrl.clone();
    destination.pathname = "/sign-in";
    destination.search = "";
    destination.searchParams.set("next", safeAuthDestination(`${request.nextUrl.pathname}${request.nextUrl.search}`));
    const redirectResponse = NextResponse.redirect(destination);
    redirectResponse.headers.set("Cache-Control", "private, no-store");
    return redirectResponse;
  }
  if (!isSupabaseConfigured()) return publicRequest ? NextResponse.next() : loginRedirect();
  let response = NextResponse.next({ request });
  const { url, key } = getSupabaseConfig();
  const client = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await client.auth.getUser();
  if (!user && !publicRequest) {
    const redirected = loginRedirect();
    response.cookies.getAll().forEach((cookie) => redirected.cookies.set(cookie));
    return redirected;
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/((?!_next/|favicon.ico|icon.svg|images/).*)"] };

const protectedRoots = ["/admin", "/faculty", "/consultations", "/tasks", "/settings", "/resources"];

export function safeAuthDestination(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\x00-\x20\\]/.test(value)) return "/";
  try {
    const url = new URL(value, "https://payoneer.invalid");
    if (url.origin !== "https://payoneer.invalid") return "/";
    if (url.pathname !== "/" && !protectedRoots.some((path) => url.pathname === path || url.pathname.startsWith(`${path}/`))) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch { return "/"; }
}

export function isPublicAuthPage(pathname: string) {
  return pathname === "/sign-in" || pathname === "/auth/callback";
}

import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";

const backend = vi.hoisted(() => ({
  configured: true, signedIn: false, disabled: false, roles: ["student"] as string[],
  login: vi.fn(), signup: vi.fn(), signout: vi.fn(), readiness: vi.fn(), exchange: vi.fn(),
  getUser: vi.fn(), emailExists: vi.fn(), refreshCookie: false,
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/registration-email", () => ({ registrationEmailExists: backend.emailExists }));
vi.mock("@/lib/supabase/config", () => ({
  isSupabaseConfigured: () => backend.configured,
  getSupabaseConfig: () => ({ url: "https://project.example.invalid", key: "test-public-key" }),
}));
vi.mock("@supabase/ssr", () => ({ createServerClient: (_url: string, _key: string, options: { cookies: { setAll: (cookies: unknown[]) => void } }) => ({ auth: { getUser: async () => {
  if (backend.refreshCookie) options.cookies.setAll([{ name: "refreshed-session", value: "test-value", options: { httpOnly: true } }]);
  return backend.getUser();
} } }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({
  auth: { getUser: backend.getUser, signInWithPassword: backend.login, signUp: backend.signup, signOut: backend.signout, exchangeCodeForSession: backend.exchange },
  rpc: backend.readiness,
  from: (table: string) => ({ select: () => ({ eq: () => table === "payoneer_profiles"
    ? { maybeSingle: async () => ({ data: { display_name: "Test account", avatar_path: null, is_active: !backend.disabled }, error: null }) }
    : { eq: async () => ({ data: backend.roles.map((role) => ({ role })), error: null }) },
  }) }),
}) }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error(`REDIRECT:${path}`); } }));

import { validateRegistration, registrationMetadata, engineeringPrograms } from "@/lib/registration";
import { safeAuthDestination } from "@/lib/auth-navigation";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/sign-out/route";
import { GET as confirmationCallback } from "@/app/auth/callback/route";
import { proxy } from "@/proxy";
import { requireWorkspaceAccount } from "@/lib/server/workspace-access";
import { SignIn } from "@/features/account/sign-in";

const valid = { firstName: "  Ana  ", middleName: "", lastName: "Santos", suffix: "", program: "Electronics Engineering", yearLevel: 1, email: "student@example.invalid", password: "test-password-123", confirmPassword: "test-password-123" };
function request(path: string, body: unknown, origin = "http://localhost:3000") {
  return new Request(`http://localhost:3000${path}`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
beforeEach(() => {
  vi.clearAllMocks();
  backend.configured = true; backend.signedIn = false; backend.disabled = false; backend.roles = ["student"]; backend.refreshCookie = false;
  backend.getUser.mockImplementation(async () => ({ data: { user: backend.signedIn ? { id: "test-id", user_metadata: {} } : null }, error: null }));
  backend.login.mockImplementation(async () => { backend.signedIn = true; return { error: null }; });
  backend.signup.mockResolvedValue({ data: { session: null, user: { id: "test-id" } }, error: null });
  backend.emailExists.mockResolvedValue(false);
  backend.signout.mockResolvedValue({ error: null }); backend.readiness.mockResolvedValue({ data: true, error: null }); backend.exchange.mockResolvedValue({ error: null });
});

describe("student registration validation", () => {
  it("accepts optional names and normalizes required names", () => {
    const result = validateRegistration(valid);
    expect(result.data?.firstName).toBe("Ana");
    expect(result.data?.middleName).toBe("");
    expect(result.data?.yearLevel).toBe(1);
  });
  it.each(engineeringPrograms)("supports %s", (program) => expect(validateRegistration({ ...valid, program }).error).toBeUndefined());
  it.each(["1", "1st year", 1.5, 0, 6, null])("rejects non-integer or invalid year %s", (yearLevel) => expect(validateRegistration({ ...valid, yearLevel }).error).toContain("year level"));
  it("requires first and last names, matching passwords and a valid program", () => {
    expect(validateRegistration({ ...valid, firstName: " " }).error).toContain("First name");
    expect(validateRegistration({ ...valid, lastName: "" }).error).toContain("Last name");
    expect(validateRegistration({ ...valid, program: "Other" }).error).toContain("program");
    expect(validateRegistration({ ...valid, confirmPassword: "different" }).error).toContain("match");
  });
  it("never forwards caller-supplied role assignments to registration metadata", () => {
    const result = validateRegistration({ ...valid, role: "admin", active: true });
    const metadata = registrationMetadata(result.data!);
    expect(metadata.year_level).toBe(1);
    expect(metadata.middle_name).toBeNull();
    expect(metadata).not.toHaveProperty("role");
    expect(metadata).not.toHaveProperty("active");
  });
});

describe("registration API", () => {
  it("validates before creating an Auth account", async () => {
    expect((await register(request("/api/auth/register", { ...valid, yearLevel: "1" }))).status).toBe(400);
    expect(backend.signup).not.toHaveBeenCalled();
  });
  it("rejects cross-origin submissions before account creation", async () => {
    expect((await register(request("/api/auth/register", valid, "https://other.example"))).status).toBe(403);
    expect(backend.signup).not.toHaveBeenCalled();
  });
  it("requires the database registration migration before signup", async () => {
    backend.readiness.mockResolvedValue({ data: null, error: { code: "PGRST202" } });
    expect((await register(request("/api/auth/register", valid))).status).toBe(503);
    expect(backend.signup).not.toHaveBeenCalled();
  });
  it("submits structured fields and returns the email-confirmation state", async () => {
    const response = await register(request("/api/auth/register", { ...valid, role: "admin" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ requiresEmailConfirmation: true });
    expect(backend.signup.mock.calls[0][0].options.data).toMatchObject({ first_name: "Ana", year_level: 1, program: "Electronics Engineering" });
    expect(backend.signup.mock.calls[0][0].options.data).not.toHaveProperty("role");
    expect(backend.signup.mock.calls[0][0].options.emailRedirectTo).toBe("http://localhost:3000/auth/callback");
  });
  it("supports projects with confirmation disabled without faking a session", async () => {
    backend.signup.mockResolvedValue({ data: { session: { access_token: "test" } }, error: null });
    expect(await (await register(request("/api/auth/register", valid))).json()).toEqual({ destination: "/", requiresEmailConfirmation: false });
  });
  it("rejects an existing email before sending another signup to Auth", async () => {
    backend.emailExists.mockResolvedValue(true);
    const response = await register(request("/api/auth/register", { ...valid, email: "  STUDENT@Example.Invalid " }));
    expect(backend.emailExists).toHaveBeenCalledWith(valid.email);
    expect(backend.signup).not.toHaveBeenCalled();
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: "email_already_registered", error: "Email already registered." });
  });
  it.each([
    { data: {}, error: { code: "user_already_exists" } },
    { data: {}, error: { code: "email_exists" } },
    { data: { session: null, user: { identities: [] } }, error: null },
  ])("handles a provider duplicate after the lookup", async (result) => {
    backend.signup.mockResolvedValue(result);
    expect((await register(request("/api/auth/register", valid))).status).toBe(409);
  });
  it("uses the configured public origin for the email callback behind a proxy", async () => {
    vi.stubEnv("PAYONEER_SITE_ORIGIN", "https://college.example");
    try {
      const response = await register(request("/api/auth/register", valid, "https://college.example"));
      expect(response.status).toBe(200);
      expect(backend.signup.mock.calls[0][0].options.emailRedirectTo).toBe("https://college.example/auth/callback");
    } finally { vi.unstubAllEnvs(); }
  });
  it("rejects malformed JSON and oversized streamed bodies", async () => {
    expect((await register(new Request("http://localhost:3000/api/auth/register", { method: "POST", headers: { Origin: "http://localhost:3000" }, body: "{" }))).status).toBe(400);
    expect((await register(request("/api/auth/register", { text: "x".repeat(17000) }))).status).toBe(413);
    expect(backend.signup).not.toHaveBeenCalled();
  });
});

describe("login and workspace authorization", () => {
  it("logs out the current browser and reports provider failures", async () => {
    expect((await logout(request("/api/auth/sign-out", {}))).status).toBe(200);
    expect(backend.signout).toHaveBeenCalledWith({ scope: "local" });
    backend.signout.mockResolvedValue({ error: { message: "Provider unavailable" } });
    expect((await logout(request("/api/auth/sign-out", {}))).status).toBe(503);
  });
  it("routes verified administrators to their own dashboard", async () => {
    backend.roles = ["admin"];
    expect(await (await login(request("/api/auth/login", { email: valid.email, password: valid.password }))).json()).toEqual({ destination: "/admin" });
  });
  it("does not send a student into an admin-only destination", async () => {
    expect(await (await login(request("/api/auth/login", { email: valid.email, password: valid.password, next: "/admin/carousel" }))).json()).toEqual({ destination: "/" });
  });
  it("clears the new session if account access is disabled or unassigned", async () => {
    backend.disabled = true;
    expect((await login(request("/api/auth/login", { email: valid.email, password: valid.password }))).status).toBe(403);
    expect(backend.signout).toHaveBeenCalledWith({ scope: "local" });
    backend.disabled = false; backend.roles = [];
    expect((await login(request("/api/auth/login", { email: valid.email, password: valid.password }))).status).toBe(403);
  });
  it("keeps invalid credentials out of the workspace", async () => {
    backend.login.mockResolvedValue({ error: { status: 400 } });
    expect((await login(request("/api/auth/login", { email: valid.email, password: "incorrect" }))).status).toBe(401);
  });
  it("guards the workspace independently of the proxy", async () => {
    await expect(requireWorkspaceAccount()).rejects.toThrow("REDIRECT:/sign-in");
    backend.signedIn = true; backend.roles = [];
    await expect(requireWorkspaceAccount()).rejects.toThrow("REDIRECT:/sign-in?status=pending");
    backend.roles = ["student"]; backend.disabled = true;
    await expect(requireWorkspaceAccount()).rejects.toThrow("REDIRECT:/sign-in?status=disabled");
  });
  it("renders no workspace navigation or shield on the account page", () => {
    const html = renderToStaticMarkup(createElement(SignIn, { configured: true, next: "/" }));
    expect(html).toContain("Log in"); expect(html).toContain("Sign in");
    expect(html).not.toContain("lucide-shield"); expect(html).not.toContain("<nav");
    expect(html).not.toContain("Quick search"); expect(html).not.toContain("Alex Dela Cruz");
  });
});

describe("request and confirmation redirects", () => {
  it.each(["/", "/faculty?q=Thesis", "/consultations/new", "/tasks", "/settings", "/resources", "/admin/carousel"])("redirects signed-out visits to %s", async (path) => {
    const response = await proxy(new NextRequest(`http://localhost:3000${path}`));
    expect(response.status).toBe(307);
    const url = new URL(response.headers.get("location")!);
    expect(url.pathname).toBe("/sign-in"); expect(url.searchParams.get("next")).toBe(path);
  });
  it("protects pages even without backend configuration", async () => {
    backend.configured = false;
    expect((await proxy(new NextRequest("http://localhost:3000/faculty"))).status).toBe(307);
  });
  it("allows public account pages, confirmation and APIs to handle their own responses", async () => {
    for (const path of ["/sign-in", "/auth/callback", "/api/auth/register", "/api/account"]) expect((await proxy(new NextRequest(`http://localhost:3000${path}`))).status).toBe(200);
  });
  it("preserves refreshed cookies when redirecting expired sessions", async () => {
    backend.refreshCookie = true;
    const response = await proxy(new NextRequest("http://localhost:3000/tasks"));
    expect(response.cookies.get("refreshed-session")?.value).toBe("test-value");
  });
  it.each(["https://other.example", "//other.example", "/\\other.example", "/sign-in", "/api/account"])("rejects unsafe login destination %s", (destination) => expect(safeAuthDestination(destination)).toBe("/"));
  it("exchanges a confirmation code and ignores external destinations", async () => {
    const response = await confirmationCallback(new Request("http://localhost:3000/auth/callback?code=example&next=https://other.example"));
    expect(backend.exchange).toHaveBeenCalledWith("example");
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
  });
  it("returns expired confirmation links to the login page", async () => {
    backend.exchange.mockResolvedValue({ error: { message: "expired" } });
    const response = await confirmationCallback(new Request("http://localhost:3000/auth/callback?code=expired"));
    expect(response.headers.get("location")).toBe("http://localhost:3000/sign-in?status=confirmation");
  });
});

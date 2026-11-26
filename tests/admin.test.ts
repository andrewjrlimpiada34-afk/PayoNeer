import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const backend = vi.hoisted(() => ({
  configured: true, signedIn: true, roles: ["admin"] as string[], disabled: false,
  config: vi.fn(), history: vi.fn(), order: vi.fn(), limit: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: () => backend.configured }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: backend.signedIn ? { id: "admin-id", user_metadata: { role: "admin" } } : null }, error: null }) },
    from: (table: string) => ({
      select: () => {
        if (table === "payoneer_profiles") return { eq: () => ({ maybeSingle: async () => ({ data: { display_name: "Admin", avatar_path: null, is_active: !backend.disabled }, error: null }) }) };
        if (table === "payoneer_user_roles") return { eq: () => ({ eq: async () => ({ data: backend.roles.map((role) => ({ role })), error: null }) }) };
        if (table === "payoneer_carousel_config") return { eq: () => ({ single: backend.config }) };
        if (table === "payoneer_carousel_history") return { order: (...args: unknown[]) => { backend.order(...args); return { limit: (size: number) => { backend.limit(size); return backend.history(); } }; } };
        throw new Error(`Unexpected table: ${table}`);
      },
    }),
  }),
}));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error(`REDIRECT:${path}`); } }));

import { GET } from "@/app/api/admin/overview/route";
import HomePage from "@/app/(workspace)/page";
import AdminLayout from "@/app/(workspace)/admin/layout";
import { defaultSlides } from "@/lib/carousel";

beforeEach(() => {
  vi.clearAllMocks();
  backend.configured = true; backend.signedIn = true; backend.roles = ["admin"]; backend.disabled = false;
  backend.config.mockResolvedValue({ data: { draft: defaultSlides, published: [defaultSlides[0]], revision: 3, published_at: "2026-10-20T08:00:00Z" }, error: null });
  backend.history.mockResolvedValue({ data: [{ revision: 3, published: true, actor_id: "admin-id", created_at: "2026-10-20T08:00:00Z" }], error: null });
});

describe("administrator overview access", () => {
  it("rejects signed-out visitors before reading publishing data", async () => {
    backend.signedIn = false;
    expect((await GET()).status).toBe(401);
    expect(backend.config).not.toHaveBeenCalled();
    expect(backend.history).not.toHaveBeenCalled();
  });
  it("rejects non-admins even when user metadata claims an admin role", async () => {
    backend.roles = ["student"];
    expect((await GET()).status).toBe(403);
    expect(backend.config).not.toHaveBeenCalled();
    expect(backend.history).not.toHaveBeenCalled();
  });
  it("rejects disabled administrators", async () => {
    backend.disabled = true;
    expect((await GET()).status).toBe(403);
    expect(backend.config).not.toHaveBeenCalled();
  });
  it("does not expose live admin data without backend configuration", async () => {
    backend.configured = false;
    expect((await GET()).status).toBe(503);
    expect(backend.history).not.toHaveBeenCalled();
  });
  it("returns real configuration and bounded history without shared caching", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const body = await response.json();
    expect(body.configuration.revision).toBe(3);
    expect(body.configuration.published).toEqual([defaultSlides[0]]);
    expect(body.history[0].revision).toBe(3);
    expect(backend.order).toHaveBeenCalledWith("revision", { ascending: false });
    expect(backend.limit).toHaveBeenCalledWith(50);
  });
  it("returns a service error instead of substituting made-up metrics", async () => {
    backend.history.mockResolvedValue({ data: null, error: { message: "Database unavailable" } });
    expect((await GET()).status).toBe(503);
  });
  it("uses default draft banners before the first saved configuration", async () => {
    backend.config.mockResolvedValue({ data: { draft: null, published: null, revision: 0, published_at: null }, error: null });
    const body = await (await GET()).json();
    expect(body.configuration.slides).toEqual(defaultSlides);
    expect(body.configuration.published).toBeNull();
  });
});

describe("administrator workspace routing", () => {
  it("routes an administrator to their dashboard from home", async () => {
    await expect(HomePage({ searchParams: Promise.resolve({}) })).rejects.toThrow("REDIRECT:/admin");
  });
  it("prioritizes admin access for an account with multiple roles", async () => {
    backend.roles = ["student", "faculty", "admin"];
    await expect(HomePage({ searchParams: Promise.resolve({}) })).rejects.toThrow("REDIRECT:/admin");
  });
  it("allows an administrator to explicitly preview the student home", async () => {
    expect(await HomePage({ searchParams: Promise.resolve({ view: "student" }) })).toBeTruthy();
  });
  it("keeps student home available to students", async () => {
    backend.roles = ["student"];
    expect(await HomePage({ searchParams: Promise.resolve({}) })).toBeTruthy();
  });
  it("requires sign-in for the admin layout", async () => {
    backend.signedIn = false;
    await expect(AdminLayout({ children: "Private content" })).rejects.toThrow("REDIRECT:/sign-in?next=/admin");
  });
  it("withholds admin child content from a non-admin account", async () => {
    backend.roles = ["faculty"];
    const result = await AdminLayout({ children: "Private content" });
    expect(result.props.className).toBe("admin-access-denied");
    expect(renderToStaticMarkup(result)).not.toContain("Private content");
  });
  it("withholds admin child content from a disabled account", async () => {
    backend.disabled = true;
    const result = await AdminLayout({ children: "Private content" });
    expect(result.props.className).toBe("admin-access-denied");
    expect(renderToStaticMarkup(result)).not.toContain("Private content");
  });
  it("requires login even when the backend is not configured", async () => {
    backend.configured = false;
    await expect(AdminLayout({ children: "Private content" })).rejects.toThrow("REDIRECT:/sign-in?next=/admin");
  });
});

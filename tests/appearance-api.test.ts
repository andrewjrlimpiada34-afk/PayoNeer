import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const backend = vi.hoisted(() => ({
  configured: true, signedIn: false, admin: false, disabled: false,
  userId: "33333333-3333-4333-8333-333333333333",
  getUser: vi.fn(), rpc: vi.fn(), upload: vi.fn(), remove: vi.fn(), upsert: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: () => backend.configured }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: backend.getUser }, rpc: backend.rpc,
    storage: { from: () => ({ upload: backend.upload, remove: backend.remove }) },
    from: () => ({
      upsert: backend.upsert,
      select: () => ({ eq: () => ({
        maybeSingle: async () => ({ data: { display_name: "Account owner", avatar_path: null, is_active: !backend.disabled }, error: null }),
        eq: async () => ({ data: backend.admin ? [{ role: "admin" }] : [], error: null }),
      }) }),
    }),
  }),
}));

import { PUT } from "@/app/api/admin/carousel/route";
import { POST as avatarUpload } from "@/app/api/profile/avatar/route";
import { defaultSlides } from "@/lib/carousel";

beforeEach(() => {
  vi.clearAllMocks();
  backend.configured = true; backend.signedIn = false; backend.admin = false; backend.disabled = false;
  backend.getUser.mockImplementation(async () => ({ data: { user: backend.signedIn ? { id: backend.userId, user_metadata: { role: "admin", is_admin: true } } : null }, error: null }));
  backend.rpc.mockResolvedValue({ data: 1, error: null });
  backend.upload.mockResolvedValue({ data: {}, error: null });
  backend.remove.mockResolvedValue({ data: {}, error: null });
  backend.upsert.mockResolvedValue({ error: null });
});

afterEach(() => vi.unstubAllEnvs());

function saveRequest(origin = "http://localhost:3000", slides: unknown = defaultSlides) {
  return new Request("http://localhost:3000/api/admin/carousel", {
    method: "PUT", headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ slides, revision: 0, publish: true, role: "admin" }),
  });
}

describe("live publishing authorization", () => {
  it("rejects unauthenticated requests", async () => {
    expect((await PUT(saveRequest())).status).toBe(401);
    expect(backend.rpc).not.toHaveBeenCalled();
  });
  it("ignores claimed administrator roles in user metadata and request bodies", async () => {
    backend.signedIn = true;
    expect((await PUT(saveRequest())).status).toBe(403);
    expect(backend.rpc).not.toHaveBeenCalled();
  });
  it("requires the same origin even for a verified administrator", async () => {
    backend.signedIn = true; backend.admin = true;
    expect((await PUT(saveRequest("https://other.example"))).status).toBe(403);
    expect(backend.getUser).not.toHaveBeenCalled();
  });
  it("has no live write path in the local preview", async () => {
    backend.configured = false;
    expect((await PUT(saveRequest())).status).toBe(503);
    expect(backend.rpc).not.toHaveBeenCalled();
  });
  it("recognizes the browser host when Next normalizes request.url", async () => {
    backend.configured = false;
    const request = new Request("http://localhost:3001/api/admin/carousel", {
      method: "PUT", headers: { Host: "127.0.0.1:3001", Origin: "http://127.0.0.1:3001" }, body: "{}",
    });
    expect((await PUT(request)).status).toBe(503);
  });
  it("does not trust a caller-supplied forwarded host", async () => {
    const request = new Request("http://localhost:3000/api/admin/carousel", {
      method: "PUT", headers: { Host: "localhost:3000", Origin: "https://other.example", "X-Forwarded-Host": "other.example", "X-Forwarded-Proto": "https" }, body: "{}",
    });
    expect((await PUT(request)).status).toBe(403);
    expect(backend.getUser).not.toHaveBeenCalled();
  });
  it("supports an explicitly configured canonical HTTPS origin", async () => {
    vi.stubEnv("PAYONEER_SITE_ORIGIN", "https://payoneer.example.edu");
    backend.configured = false;
    const request = new Request("http://internal:3000/api/admin/carousel", {
      method: "PUT", headers: { Host: "internal:3000", Origin: "https://payoneer.example.edu" }, body: "{}",
    });
    expect((await PUT(request)).status).toBe(503);
  });
  it("rejects disabled accounts", async () => {
    backend.signedIn = true; backend.admin = true; backend.disabled = true;
    expect((await PUT(saveRequest())).status).toBe(403);
  });
  it("passes valid changes and revision to the atomic database function", async () => {
    backend.signedIn = true; backend.admin = true;
    expect((await PUT(saveRequest())).status).toBe(200);
    expect(backend.rpc).toHaveBeenCalledWith("payoneer_save_carousel", { p_slides: defaultSlides, p_revision: 0, p_publish: true });
  });
  it("rejects invalid slide content before a database write", async () => {
    backend.signedIn = true; backend.admin = true;
    expect((await PUT(saveRequest("http://localhost:3000", [{ ...defaultSlides[0], ctaDestination: "javascript:alert(1)" }]))).status).toBe(400);
    expect(backend.rpc).not.toHaveBeenCalled();
  });
  it("surfaces conflicting administrator saves as HTTP 409", async () => {
    backend.signedIn = true; backend.admin = true;
    backend.rpc.mockResolvedValue({ data: null, error: { code: "40001" } });
    expect((await PUT(saveRequest())).status).toBe(409);
  });
});

describe("profile photo ownership", () => {
  it("uses the verified account ID even when another owner is supplied", async () => {
    backend.signedIn = true;
    const form = new FormData();
    form.set("image", new Blob(["RIFF0000WEBP"], { type: "image/webp" }), "photo.webp");
    form.set("userId", "44444444-4444-4444-8444-444444444444");
    const response = await avatarUpload(new Request("http://localhost:3000/api/profile/avatar", { method: "POST", headers: { Origin: "http://localhost:3000" }, body: form }));
    expect(response.status).toBe(200);
    expect(backend.upload.mock.calls[0][0]).toMatch(new RegExp(`^${backend.userId}/`));
    expect(backend.upsert.mock.calls[0][0].id).toBe(backend.userId);
  });
  it("rejects a spoofed raster MIME type before uploading", async () => {
    backend.signedIn = true;
    const form = new FormData(); form.set("image", new Blob(["<svg>"], { type: "image/png" }), "photo.png");
    const response = await avatarUpload(new Request("http://localhost:3000/api/profile/avatar", { method: "POST", headers: { Origin: "http://localhost:3000" }, body: form }));
    expect(response.status).toBe(400);
    expect(backend.upload).not.toHaveBeenCalled();
  });
});

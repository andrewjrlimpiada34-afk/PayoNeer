import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { detectImageType } from "@/lib/image-validation";

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string; path: string[] }> }) {
  if (!isSupabaseConfigured()) return new Response(null, { status: 404 });
  const { kind, path } = await params;
  if (!["avatar", "carousel"].includes(kind) || path.length !== 2 || !path.every((part) => part !== "." && part !== ".." && /^[a-zA-Z0-9_.-]+$/.test(part))) return new Response(null, { status: 404 });
  const client = await createClient();
  // Storage RLS authorizes published banners, or current/admin private images.
  const { data, error } = await client.storage.from(kind === "avatar" ? "payoneer-avatars" : "payoneer-carousel").download(path.join("/"));
  if (error || !data) return new Response(null, { status: 404 });
  const bytes = new Uint8Array(await data.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return new Response(null, { status: 415 });
  return new Response(bytes, { headers: { "Content-Type": type, "Cache-Control": "private, max-age=60", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" } });
}

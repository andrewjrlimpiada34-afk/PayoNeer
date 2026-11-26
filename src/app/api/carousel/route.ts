import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { defaultSlides, validateSlides } from "@/lib/carousel";

export async function GET() {
  if (!isSupabaseConfigured()) return Response.json({ slides: defaultSlides });
  const client = await createClient();
  const { data, error } = await client.rpc("payoneer_published_carousel");
  if (error) return Response.json({ error: "Published banners are temporarily unavailable.", slides: [defaultSlides[0]] }, { status: 503 });
  // The database RPC exposes only published and enabled content.
  const slides = data === null ? defaultSlides : data;
  if (validateSlides(slides)) return Response.json({ slides: [defaultSlides[0]] });
  return Response.json({ slides: slides.length ? slides : [defaultSlides[0]] }, { headers: { "Cache-Control": "no-store" } });
}

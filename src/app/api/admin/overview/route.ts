import { apiFailure, ApiError, requireAccount } from "@/lib/server/account";
import { createClient } from "@/lib/supabase/server";
import { defaultSlides, validateSlides } from "@/lib/carousel";
import type { AdminOverview } from "@/types/admin";

export async function GET() {
  try {
    await requireAccount(true);
    const client = await createClient();
    const [configuration, history] = await Promise.all([
      client.from("payoneer_carousel_config").select("draft,published,revision,published_at").eq("id", 1).single(),
      client.from("payoneer_carousel_history").select("revision,published,actor_id,created_at").order("revision", { ascending: false }).limit(50),
    ]);
    if (configuration.error || history.error || !configuration.data) throw new ApiError("Administrator data could not be loaded. Check your connection and database setup.", 503);
    const config = configuration.data;
    if (validateSlides(config.draft ?? defaultSlides) || (config.published !== null && validateSlides(config.published))) throw new ApiError("The saved carousel configuration is invalid. Contact your database administrator.", 503);
    const data: AdminOverview = {
      configuration: { slides: config.draft ?? defaultSlides, published: config.published, revision: config.revision, publishedAt: config.published_at },
      history: history.data ?? [],
    };
    return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiFailure(error); }
}

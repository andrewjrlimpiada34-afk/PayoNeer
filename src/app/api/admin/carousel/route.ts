import { apiFailure, ApiError, checkOrigin, requireAccount } from "@/lib/server/account";
import { createClient } from "@/lib/supabase/server";
import { defaultSlides, validateSlides } from "@/lib/carousel";

export async function GET() {
  try {
    await requireAccount(true);
    const client = await createClient();
    const { data, error } = await client.from("payoneer_carousel_config").select("draft,published,revision,published_at").eq("id", 1).single();
    if (error) throw new ApiError("The carousel configuration is unavailable. Check the migration setup.", 503);
    return Response.json({ slides: data.draft ?? defaultSlides, published: data.published, revision: data.revision, publishedAt: data.published_at }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiFailure(error); }
}

export async function PUT(request: Request) {
  try {
    checkOrigin(request);
    await requireAccount(true);
    if (Number(request.headers.get("content-length")) > 100_000) throw new ApiError("This configuration is too large.", 413);
    const body = await request.json();
    const error = validateSlides(body.slides);
    if (error) throw new ApiError(error, 400);
    if (!Number.isInteger(body.revision) || body.revision < 0 || typeof body.publish !== "boolean") throw new ApiError("Invalid carousel save request.", 400);
    const client = await createClient();
    const { data, error: saveError } = await client.rpc("payoneer_save_carousel", { p_slides: body.slides, p_revision: body.revision, p_publish: body.publish });
    if (saveError?.code === "40001") throw new ApiError("Another administrator changed this carousel. Reload before saving.", 409);
    if (saveError) throw new ApiError("The carousel could not be saved. Verify image uploads and administrator permissions.", 400);
    return Response.json({ revision: data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiFailure(error); }
}

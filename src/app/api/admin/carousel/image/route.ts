import { apiFailure, ApiError, checkOrigin, requireAccount } from "@/lib/server/account";
import { createClient } from "@/lib/supabase/server";
import { BANNER_MAX_BYTES, detectImageType, validateImageFile } from "@/lib/image-validation";

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const account = await requireAccount(true);
    const form = await request.formData();
    const image = form.get("image");
    if (!(image instanceof File)) throw new ApiError("Choose a banner image.", 400);
    const invalid = validateImageFile(image, BANNER_MAX_BYTES);
    if (invalid) throw new ApiError(invalid, 400);
    const bytes = new Uint8Array(await image.arrayBuffer());
    if (detectImageType(bytes) !== image.type) throw new ApiError("The image content does not match its file type.", 400);
    const extension = image.type === "image/jpeg" ? "jpg" : image.type === "image/png" ? "png" : "webp";
    const path = `${account.id}/${crypto.randomUUID()}.${extension}`;
    const client = await createClient();
    const { error } = await client.storage.from("payoneer-carousel").upload(path, bytes, { contentType: image.type, upsert: false });
    if (error) throw new ApiError("The banner could not be uploaded. Check storage setup and administrator access.", 400);
    return Response.json({ image: path });
  } catch (error) { return apiFailure(error); }
}

import { apiFailure, ApiError, checkOrigin, requireAccount } from "@/lib/server/account";
import { createClient } from "@/lib/supabase/server";
import { detectImageType, validateImageFile } from "@/lib/image-validation";

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const account = await requireAccount();
    const form = await request.formData();
    const file = form.get("image");
    if (!(file instanceof File)) throw new ApiError("Select an image to upload.", 400);
    const invalid = validateImageFile(file);
    if (invalid) throw new ApiError(invalid, 400);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (detectImageType(bytes) !== file.type) throw new ApiError("The image content does not match its file type.", 400);
    const client = await createClient();
    const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
    const path = `${account.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await client.storage.from("payoneer-avatars").upload(path, bytes, { contentType: file.type, upsert: false });
    if (uploadError) throw new ApiError("The photo could not be uploaded. Check storage setup and permissions.", 400);
    const { error: profileError } = await client.from("payoneer_profiles").upsert({ id: account.id, display_name: account.displayName, avatar_path: path, updated_at: new Date().toISOString() }, { onConflict: "id" });
    if (profileError) {
      await client.storage.from("payoneer-avatars").remove([path]);
      throw new ApiError("Your photo was not changed. Check profile permissions and try again.", 400);
    }
    if (account.avatarPath) await client.storage.from("payoneer-avatars").remove([account.avatarPath]);
    return Response.json({ avatarPath: path });
  } catch (error) { return apiFailure(error); }
}

export async function DELETE(request: Request) {
  try {
    checkOrigin(request);
    const account = await requireAccount();
    const client = await createClient();
    const { error } = await client.from("payoneer_profiles").update({ avatar_path: null, updated_at: new Date().toISOString() }).eq("id", account.id);
    if (error) throw new ApiError("Your photo could not be removed.", 400);
    if (account.avatarPath) await client.storage.from("payoneer-avatars").remove([account.avatarPath]);
    return Response.json({ avatarPath: null });
  } catch (error) { return apiFailure(error); }
}

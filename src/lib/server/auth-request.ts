import "server-only";
import { ApiError } from "./account";

export async function readAuthBody(request: Request): Promise<Record<string, unknown>> {
  const limit = 16_384;
  if (Number(request.headers.get("content-length")) > limit) throw new ApiError("This form is too large.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError("Submit a completed form.", 400);
  const decoder = new TextDecoder();
  let size = 0, text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) { await reader.cancel(); throw new ApiError("This form is too large.", 413); }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  let body: unknown;
  try { body = JSON.parse(text); } catch { throw new ApiError("Submit a valid form.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError("Submit a completed form.", 400);
  return body as Record<string, unknown>;
}

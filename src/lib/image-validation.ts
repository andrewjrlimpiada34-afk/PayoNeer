export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const BANNER_MAX_BYTES = 10 * 1024 * 1024;

export function validateImageFile(file: { type: string; size: number }, limit = AVATAR_MAX_BYTES) {
  if (!IMAGE_TYPES.includes(file.type)) return "Choose a JPG, JPEG, PNG, or WebP image.";
  if (file.size === 0) return "This image file is empty.";
  if (file.size > limit) return `Choose an image smaller than ${limit / 1024 / 1024} MB.`;
  return null;
}

export function detectImageType(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export function cropRectangle(width: number, height: number, zoom: number, x: number, y: number) {
  const side = Math.min(width, height) / Math.max(1, Math.min(3, zoom));
  return {
    x: (width - side) * (Math.max(-1, Math.min(1, x)) + 1) / 2,
    y: (height - side) * (Math.max(-1, Math.min(1, y)) + 1) / 2,
    side,
  };
}

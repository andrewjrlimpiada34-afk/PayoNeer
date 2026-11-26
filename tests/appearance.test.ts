import { describe, expect, it } from "vitest";
import { defaultSlides, initialCarousel, publishedSlides, reorderSlides, safeDestination, stageCarouselSave, validateSlides } from "@/lib/carousel";
import { AVATAR_MAX_BYTES, cropRectangle, detectImageType, validateImageFile } from "@/lib/image-validation";

describe("published carousel isolation", () => {
  it("does not publish edits when a draft is saved", () => {
    const original = stageCarouselSave(initialCarousel(), defaultSlides, true);
    const edits = original.slides.map((slide) => ({ ...slide, title: "Unpublished draft" }));
    const next = stageCarouselSave(original, edits, false);
    expect(next.slides[0].title).toBe("Unpublished draft");
    expect(publishedSlides(next)[0].title).toBe(defaultSlides[0].title);
    expect(next.publishedAt).toBe(original.publishedAt);
    expect(original.slides[0].title).toBe(defaultSlides[0].title);
  });
  it("publishes only active slides and snapshots their content", () => {
    const edits = defaultSlides.map((slide, index) => ({ ...slide, active: index === 1 }));
    const next = stageCarouselSave(initialCarousel(), edits, true);
    edits[1].title = "Changed after publish";
    expect(publishedSlides(next)).toHaveLength(1);
    expect(publishedSlides(next)[0].id).toBe(defaultSlides[1].id);
    expect(publishedSlides(next)[0].title).toBe(defaultSlides[1].title);
    expect(next.revision).toBe(1);
  });
  it("uses a fallback when all published slides are disabled or deleted", () => {
    expect(publishedSlides(stageCarouselSave(initialCarousel(), [], true))).toEqual([defaultSlides[0]]);
  });
  it("reorders without mutating the original list", () => {
    const moved = reorderSlides(defaultSlides, 0, 1);
    expect(moved.map((slide) => slide.id)).toEqual([defaultSlides[1].id, defaultSlides[0].id]);
    expect(moved.map((slide) => slide.position)).toEqual([0, 1]);
    expect(defaultSlides[0].position).toBe(0);
  });
});

describe("carousel input boundaries", () => {
  it("accepts the built-in slides", () => expect(validateSlides(defaultSlides)).toBeNull());
  it("rejects script, protocol-relative, and disguised redirect destinations", () => {
    for (const destination of ["javascript:alert(1)", "//evil.example", "/\\evil.example", "data:text/html,script", "http://example.com", "/path\n//evil"]) {
      expect(safeDestination(destination)).toBe(false);
    }
    expect(safeDestination("/faculty?q=IoT")).toBe(true);
    expect(safeDestination("https://example.edu/engineering")).toBe(true);
  });
  it("requires descriptive text and paired button fields", () => {
    expect(validateSlides([{ ...defaultSlides[0], imageAlt: "" }])).toContain("Describe");
    expect(validateSlides([{ ...defaultSlides[0], ctaDestination: "" }])).toContain("both");
    expect(validateSlides([{ ...defaultSlides[0], ctaDestination: "javascript:alert(1)" }])).toContain("HTTPS");
  });
  it("rejects duplicate IDs and excess slides", () => {
    expect(validateSlides([defaultSlides[0], defaultSlides[0]])).toContain("unique");
    expect(validateSlides(Array.from({ length: 11 }, () => defaultSlides[0]))).toContain("10");
  });
  it("keeps local image references out of the live publishing API", () => {
    const slides = [{ ...defaultSlides[0], image: "local:33333333-3333-4333-8333-333333333333" }];
    expect(validateSlides(slides, true)).toBeNull();
    expect(validateSlides(slides)).toContain("background image");
  });
});

describe("profile image handling", () => {
  it("accepts raster images and rejects SVG, empty, and oversized files", () => {
    expect(validateImageFile({ type: "image/webp", size: 5000 })).toBeNull();
    expect(validateImageFile({ type: "image/svg+xml", size: 5000 })).toContain("JPG");
    expect(validateImageFile({ type: "image/jpeg", size: AVATAR_MAX_BYTES + 1 })).toContain("5 MB");
    expect(validateImageFile({ type: "image/png", size: 0 })).toContain("empty");
  });
  it("checks binary content independently of the declared MIME type", () => {
    expect(detectImageType(new Uint8Array([137,80,78,71,13,10,26,10]))).toBe("image/png");
    expect(detectImageType(new Uint8Array([255,216,255,224]))).toBe("image/jpeg");
    expect(detectImageType(new TextEncoder().encode("RIFF0000WEBP"))).toBe("image/webp");
    expect(detectImageType(new TextEncoder().encode("<svg>"))).toBeNull();
  });
  it("keeps zoomed and repositioned crop rectangles inside source bounds", () => {
    expect(cropRectangle(1600, 800, 1, 0, 0)).toEqual({ x: 400, y: 0, side: 800 });
    for (const [width, height] of [[1600,800], [800,1600], [800,800]]) {
      for (const position of [-100, -1, 0, 1, 100]) {
        const crop = cropRectangle(width, height, 3, position, position);
        expect(crop.x).toBeGreaterThanOrEqual(0); expect(crop.y).toBeGreaterThanOrEqual(0);
        expect(crop.x + crop.side).toBeLessThanOrEqual(width + .001);
        expect(crop.y + crop.side).toBeLessThanOrEqual(height + .001);
      }
    }
  });
});

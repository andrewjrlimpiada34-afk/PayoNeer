import type { CarouselConfiguration, CarouselSlide } from "@/types/appearance";

const initialDate = "2026-10-20T00:00:00Z";
export const defaultSlides: CarouselSlide[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Big questions.\nBetter conversations.",
    description: "Connect with your engineering faculty and turn a little advice into your next step forward.",
    image: "/images/engineering-lab.webp",
    imageAlt: "An engineering adviser and two students working together on an electronics prototype in a laboratory.",
    ctaLabel: "Book a consultation", ctaDestination: "/consultations/new",
    active: true, position: 0, focalX: 70, focalY: 10,
    createdAt: initialDate, updatedAt: initialDate,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    title: "Your next idea.\nA clearer direction.",
    description: "Find the right expertise, share your progress, and make room for what comes next.",
    image: "/images/project-studio.webp",
    imageAlt: "Three engineering students discussing a building model and technical drawings in a campus project studio.",
    ctaLabel: "Find your faculty", ctaDestination: "/faculty",
    active: true, position: 1, focalX: 72, focalY: 10,
    createdAt: initialDate, updatedAt: initialDate,
  },
];

export function initialCarousel(): CarouselConfiguration {
  return { slides: defaultSlides.map((slide) => ({ ...slide })), published: null, revision: 0, publishedAt: null };
}

export function safeDestination(value: string) {
  if (!value || /[\x00-\x20\\]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

export function validImageReference(value: string, local = false) {
  return defaultSlides.some((slide) => slide.image === value)
    || /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|jpg|png)$/i.test(value)
    || (local && /^local:[0-9a-f-]{36}$/i.test(value));
}

export function validateSlides(value: unknown, local = false): string | null {
  if (!Array.isArray(value) || value.length > 10) return "A carousel can contain up to 10 slides.";
  const ids = new Set<string>();
  for (const slide of value) {
    if (!slide || typeof slide !== "object" || !/^[0-9a-f-]{36}$/i.test(slide.id) || ids.has(slide.id)) return "Each slide needs a unique ID.";
    ids.add(slide.id);
    if (typeof slide.title !== "string" || !slide.title.trim() || slide.title.length > 120) return "Give every slide a heading of 1–120 characters.";
    if (typeof slide.description !== "string" || slide.description.length > 400) return "Keep descriptions under 400 characters.";
    if (typeof slide.image !== "string" || !validImageReference(slide.image, local)) return "Upload a background image for every slide.";
    if (typeof slide.imageAlt !== "string" || !slide.imageAlt.trim() || slide.imageAlt.length > 240) return "Describe each background image in 1–240 characters.";
    if (typeof slide.active !== "boolean") return "Choose whether each slide is enabled.";
    if (typeof slide.ctaLabel !== "string" || slide.ctaLabel.length > 50 || typeof slide.ctaDestination !== "string" || slide.ctaDestination.length > 500) return "Keep button labels under 50 characters and destinations under 500 characters.";
    if (Boolean(slide.ctaLabel.trim()) !== Boolean(slide.ctaDestination.trim())) return "Provide both a button label and destination, or leave both empty.";
    if (slide.ctaDestination && !safeDestination(slide.ctaDestination)) return "Use a local path or a secure HTTPS button destination.";
    if (!Number.isInteger(slide.position) || slide.position < 0 || slide.position > 9) return "Slide positions must be between 0 and 9.";
    if (![slide.focalX, slide.focalY].every((number) => typeof number === "number" && Number.isFinite(number) && number >= 0 && number <= 100)) return "Image positions must be between 0 and 100.";
    if (![slide.createdAt, slide.updatedAt].every((date) => typeof date === "string" && Number.isFinite(Date.parse(date)))) return "Slide timestamps are invalid.";
  }
  return null;
}

export function publishedSlides(configuration: CarouselConfiguration) {
  const source = configuration.published ?? defaultSlides;
  const active = source.filter((slide) => slide.active).sort((a, b) => a.position - b.position);
  return active.length ? active : [defaultSlides[0]];
}

export function stageCarouselSave(current: CarouselConfiguration, slides: CarouselSlide[], publish: boolean): CarouselConfiguration {
  const draft = slides.map((slide) => ({ ...slide }));
  return {
    ...current, slides: draft, revision: current.revision + 1,
    published: publish ? draft.filter((slide) => slide.active).map((slide) => ({ ...slide })) : current.published,
    publishedAt: publish ? new Date().toISOString() : current.publishedAt,
  };
}

export function reorderSlides(slides: CarouselSlide[], from: number, to: number) {
  if (from < 0 || to < 0 || from >= slides.length || to >= slides.length) return slides;
  const next = [...slides];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next.map((slide, index) => ({ ...slide, position: index }));
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import { useAppearance, useMediaSource } from "./appearance-provider";
import { defaultSlides, safeDestination } from "@/lib/carousel";
import type { CarouselSlide } from "@/types/appearance";

function SlideImage({ slide, active, first }: { slide: CarouselSlide; active: boolean; first: boolean }) {
  const source = useMediaSource(slide.image, "carousel");
  const [failedSource, setFailedSource] = useState<string>();
  return <div className={`carousel-image ${active ? "carousel-image-active" : ""}`} aria-hidden={!active}>
    {source && <img key={source} src={source === failedSource ? defaultSlides[0].image : source} alt={active ? slide.imageAlt : ""} width={1800} height={600} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} onError={() => setFailedSource(source)} style={{ objectPosition: `${slide.focalX}% ${slide.focalY}%` }} />}
  </div>;
}

export function HeroCarousel({ previewSlides }: { previewSlides?: CarouselSlide[] }) {
  const { slides: published } = useAppearance();
  const slides = previewSlides?.length ? previewSlides : published;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);
  const touchStart = useRef<number | null>(null);
  const activeIndex = index % slides.length;
  const slide = slides[activeIndex];
  const stopped = paused || hovered || focused || reducedMotion || hidden || Boolean(previewSlides);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReducedMotion(media.matches);
    const visibility = () => setHidden(document.hidden);
    motion(); visibility();
    media.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    return () => { media.removeEventListener("change", motion); document.removeEventListener("visibilitychange", visibility); };
  }, []);

  useEffect(() => {
    if (stopped || slides.length < 2) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [slides.length, stopped]);

  function move(next: number) { setPaused(true); setIndex((next + slides.length) % slides.length); }

  return <section className="hero-carousel" role="region" aria-roledescription="carousel" aria-label={previewSlides ? "Banner preview" : "College highlights"}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    onKeyDown={(event) => { if (event.key === "ArrowRight") { event.preventDefault(); move(activeIndex + 1); } if (event.key === "ArrowLeft") { event.preventDefault(); move(activeIndex - 1); } }}
    onTouchStart={(event) => { touchStart.current = event.changedTouches[0].clientX; setPaused(true); }}
    onTouchEnd={(event) => { if (touchStart.current === null) return; const difference = event.changedTouches[0].clientX - touchStart.current; if (Math.abs(difference) > 45) move(activeIndex + (difference < 0 ? 1 : -1)); touchStart.current = null; }}>
    {slides.map((item, position) => <SlideImage key={item.id} slide={item} active={position === activeIndex} first={position === 0} />)}
    <div className="carousel-overlay" />
    <div className={`carousel-copy ${slide.title.length > 70 ? "carousel-copy-long" : ""}`} aria-live={paused ? "polite" : "off"} aria-atomic="true">
      <span className="carousel-eyebrow"><span />YOUR IDEAS. THE RIGHT DIRECTION.</span>
      <h2 key={slide.id}>{slide.title}</h2>
      <p>{slide.description}</p>
      {slide.ctaLabel && safeDestination(slide.ctaDestination) && <Link href={slide.ctaDestination} className="button button-primary" onClick={(event) => { if (previewSlides) event.preventDefault(); setPaused(true); }}>{slide.ctaLabel}<ArrowUpRight size={17} /></Link>}
    </div>
    <div className="carousel-controls">
      <span className="carousel-count">{String(activeIndex + 1).padStart(2, "0")} <span>/ {String(slides.length).padStart(2, "0")}</span></span>
      {slides.length > 1 && <><div className="carousel-pagination">{slides.map((item, position) => <button type="button" key={item.id} className={position === activeIndex ? "carousel-dot-active" : ""} aria-label={`Go to slide ${position + 1}: ${item.title.replace(/\n/g, " ")}`} aria-current={position === activeIndex ? "true" : undefined} onClick={() => move(position)} />)}</div>
        <button type="button" className="carousel-control" aria-label="Previous slide" onClick={() => move(activeIndex - 1)}><ArrowLeft size={16} /></button>
        <button type="button" className="carousel-control" aria-label="Next slide" onClick={() => move(activeIndex + 1)}><ArrowRight size={16} /></button>
        {!previewSlides && <button type="button" className="carousel-control" aria-label={paused ? "Resume slideshow" : "Pause slideshow"} onClick={() => setPaused(!paused)}>{paused ? <Play size={13} /> : <Pause size={13} />}</button>}
      </>}
    </div>
  </section>;
}

"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, Check, Eye, GripVertical, ImagePlus, Plus, Save, Send, Trash2 } from "lucide-react";
import { HeroCarousel } from "@/components/hero-carousel";
import { PageHeading } from "@/components/ui";
import { useAppearance, useMediaSource } from "@/components/appearance-provider";
import { defaultSlides, initialCarousel, reorderSlides, validateSlides } from "@/lib/carousel";
import { BANNER_MAX_BYTES, validateImageFile } from "@/lib/image-validation";
import { loadLocalCarousel, saveLocalCarousel, writeLocal } from "@/lib/local-appearance";
import type { CarouselConfiguration, CarouselSlide } from "@/types/appearance";

function Thumbnail({ slide }: { slide: CarouselSlide }) {
  const source = useMediaSource(slide.image, "carousel");
  return <span className="slide-thumbnail">{source && <img src={source} alt="" width={80} height={56} style={{ objectPosition: `${slide.focalX}% ${slide.focalY}%` }} />}</span>;
}

export function CarouselManager({ local }: { local: boolean }) {
  const { refresh } = useAppearance();
  const [configuration, setConfiguration] = useState<CarouselConfiguration>(initialCarousel);
  const [slides, setSlides] = useState<CarouselSlide[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const dragIndex = useRef<number | null>(null);
  const uploader = useRef<HTMLInputElement>(null);
  const selectedIndex = slides.findIndex((slide) => slide.id === selectedId);
  const selected = slides[selectedIndex];

  async function load() {
    setError(""); setReady(false);
    try {
      let data: CarouselConfiguration;
      if (local) data = await loadLocalCarousel();
      else {
        const response = await fetch("/api/admin/carousel", { cache: "no-store" });
        data = await response.json();
        if (!response.ok) throw new Error((data as unknown as { error: string }).error);
      }
      setConfiguration(data); setSlides(data.slides); setSelectedId(data.slides[0]?.id ?? ""); setDirty(false);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The editor could not be loaded."); }
    finally { setReady(true); }
  }
  useEffect(() => { void load(); }, [local]);

  function change(patch: Partial<CarouselSlide>) {
    setSlides((current) => current.map((slide) => slide.id === selectedId ? { ...slide, ...patch, updatedAt: new Date().toISOString() } : slide));
    setDirty(true); setMessage("");
  }

  function move(from: number, to: number) {
    setSlides((current) => reorderSlides(current, from, to)); setDirty(true); setMessage("");
  }

  function add() {
    if (slides.length >= 10) return;
    const now = new Date().toISOString();
    const next = { ...defaultSlides[0], id: crypto.randomUUID(), title: "A new perspective.", description: "", ctaLabel: "", ctaDestination: "", active: false, position: slides.length, createdAt: now, updatedAt: now };
    setSlides((current) => [...current, next]); setSelectedId(next.id); setDirty(true); setMessage(""); setDeleting(false);
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file || !selected) return;
    const invalid = validateImageFile(file, BANNER_MAX_BYTES);
    if (invalid) { setError(invalid); return; }
    setBusy(true); setError("");
    try {
      // Decode/re-encode to strip metadata and keep banner downloads small.
      const bitmap = await createImageBitmap(file);
      if (bitmap.width < 640 || bitmap.height < 240) { bitmap.close(); throw new Error("Use a banner at least 640 × 240 pixels."); }
      const scale = Math.min(1, 1920 / bitmap.width, 1080 / bitmap.height);
      const canvas = document.createElement("canvas"); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
      const context = canvas.getContext("2d");
      if (!context) { bitmap.close(); throw new Error("Your browser could not process this image."); }
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      const optimized = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("The image could not be prepared.")), "image/webp", .86));
      let image: string;
      if (local) { image = `local:${crypto.randomUUID()}`; await writeLocal(image, optimized); }
      else {
        const body = new FormData(); body.set("image", optimized, "banner.webp");
        const response = await fetch("/api/admin/carousel/image", { method: "POST", body });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        image = data.image;
      }
      change({ image }); setMessage("Background image ready. Add an image description, then save or publish.");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The background could not be uploaded."); }
    finally { setBusy(false); }
  }

  async function save(publish: boolean) {
    const invalid = validateSlides(slides, local);
    if (invalid) { setError(invalid); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      let next: CarouselConfiguration;
      if (local) next = await saveLocalCarousel(slides, configuration.revision, publish);
      else {
        const response = await fetch("/api/admin/carousel", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slides, revision: configuration.revision, publish }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        next = { slides, revision: data.revision, published: publish ? slides.filter((slide) => slide.active) : configuration.published, publishedAt: publish ? new Date().toISOString() : configuration.publishedAt };
      }
      setConfiguration(next); setDirty(false);
      setMessage(publish ? local ? "Published to this browser’s overview. Your other demo records are unchanged." : "Your active slides are published to the overview." : "Draft saved. The published overview is unchanged.");
      if (publish) await refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Changes could not be saved."); }
    finally { setBusy(false); }
  }

  function remove() {
    const next = slides.filter((slide) => slide.id !== selectedId).map((slide, position) => ({ ...slide, position }));
    setSlides(next); setSelectedId(next[0]?.id ?? ""); setDirty(true); setDeleting(false); setMessage("");
  }

  return <>
    <Link href="/admin" className="back-link"><ArrowLeft size={15} />Administrator overview</Link>
    <PageHeading eyebrow="THE FIRST IMPRESSION, REIMAGINED" title="Carousel management." description="Thoughtful stories. A little inspiration. Make the overview your own." action={<div className="studio-actions"><button className="button button-secondary" onClick={() => save(false)} disabled={!ready || busy}><Save size={15} />Save draft</button><button className="button button-primary" onClick={() => save(true)} disabled={!ready || busy}><Send size={15} />{busy ? "Saving…" : local ? "Publish local preview" : "Publish changes"}</button></div>} />
    {local && <div className="local-studio-notice"><span className="local-mode-dot" /><div><strong>Local preview studio</strong><p>Images, drafts, and published slides stay in this browser. Live publishing requires a verified administrator after Supabase setup.</p></div><Link href="/settings">Profile settings</Link></div>}
    <div className="studio-status"><span><span className={`studio-status-dot ${dirty ? "is-dirty" : ""}`} />{dirty ? "Unpublished changes" : "All saved changes are up to date"}</span><span>{slides.filter((slide) => slide.active).length} enabled · {slides.length} / 10 slides{configuration.publishedAt && ` · Published ${new Date(configuration.publishedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`}</span></div>
    {error && <div className="studio-error" role="alert"><span>{error}</span><button className="text-button" onClick={load} disabled={busy}>Reload saved version</button></div>}
    {message && <div className="studio-success" role="status"><Check size={16} />{message}</div>}
    {!ready ? <div className="workspace-loading" role="status">Loading your slides…</div> : <div className="studio-layout"><aside className="panel slide-list-panel"><div className="slide-list-heading"><h2>Your slides</h2><button className="icon-button" onClick={add} disabled={busy || slides.length >= 10} aria-label="Add slide"><Plus size={18} /></button></div><p className="slide-order-help">Drag to reorder, or use the arrow buttons.</p><ol className="slide-list">{slides.map((slide, index) => <li key={slide.id} className={slide.id === selectedId ? "slide-selected" : ""} draggable={!busy} onDragStart={(event) => { dragIndex.current = index; event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", slide.id); }} onDragOver={(event) => { if (dragIndex.current !== null) event.preventDefault(); }} onDrop={(event) => { event.preventDefault(); if (dragIndex.current !== null) move(dragIndex.current, index); dragIndex.current = null; }} onDragEnd={() => { dragIndex.current = null; }}>
      <span className="drag-handle" aria-hidden="true"><GripVertical size={15} /></span><button className="slide-select" aria-pressed={slide.id === selectedId} onClick={() => { setSelectedId(slide.id); setDeleting(false); }} disabled={busy}><Thumbnail slide={slide} /><span><strong>{slide.title.replace(/\n/g, " ")}</strong><small>{String(index + 1).padStart(2, "0")} · {slide.active ? "Enabled" : "Disabled"}</small></span></button><div className="slide-move-buttons"><button aria-label={`Move slide ${index + 1} up`} disabled={busy || index === 0} onClick={() => move(index, index - 1)}><ArrowUp size={12} /></button><button aria-label={`Move slide ${index + 1} down`} disabled={busy || index === slides.length - 1} onClick={() => move(index, index + 1)}><ArrowDown size={12} /></button></div></li>)}</ol><button className="add-slide-button" onClick={add} disabled={busy || slides.length >= 10}><Plus size={15} />Add a slide</button></aside>
      <div className="studio-editor">{selected ? <><section className="panel content-panel slide-fields"><div className="slide-editor-heading"><div><p className="eyebrow">SLIDE {String(selectedIndex + 1).padStart(2, "0")}</p><h2>Give it a little direction.</h2></div><label className="toggle-label"><input type="checkbox" checked={selected.active} onChange={(event) => change({ active: event.target.checked })} disabled={busy} /><span className="toggle-track" /><span>{selected.active ? "Enabled" : "Disabled"}</span></label></div><div className="slide-field-columns"><div><label className="field-label" htmlFor="slide-title">Heading</label><textarea id="slide-title" className="form-input" value={selected.title} rows={2} maxLength={120} onChange={(event) => change({ title: event.target.value })} disabled={busy} /><label className="field-label" htmlFor="slide-description">Supporting description</label><textarea id="slide-description" className="form-input" value={selected.description} rows={3} maxLength={400} onChange={(event) => change({ description: event.target.value })} disabled={busy} /></div><div className="banner-upload-card"><Thumbnail slide={selected} /><input ref={uploader} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Upload slide background" onChange={upload} /><button className="button button-secondary button-full" onClick={() => uploader.current?.click()} disabled={busy}><ImagePlus size={15} />Replace image</button><p>JPG, PNG or WebP · up to 10 MB.<br />A wide image works best.</p></div></div><label className="field-label" htmlFor="image-alt">Image description <span>For screen readers</span></label><input id="image-alt" className="form-input" value={selected.imageAlt} maxLength={240} onChange={(event) => change({ imageAlt: event.target.value })} disabled={busy} /><div className="form-two-columns"><div><label className="field-label" htmlFor="cta-label">Button label <span>Optional</span></label><input id="cta-label" className="form-input" placeholder="e.g. Find your faculty" value={selected.ctaLabel} maxLength={50} onChange={(event) => change({ ctaLabel: event.target.value })} disabled={busy} /></div><div><label className="field-label" htmlFor="cta-link">Button destination</label><input id="cta-link" className="form-input" placeholder="/faculty or https://…" value={selected.ctaDestination} maxLength={500} onChange={(event) => change({ ctaDestination: event.target.value })} disabled={busy} /></div></div><div className="slide-image-position"><label>Horizontal focus<input type="range" min={0} max={100} value={selected.focalX} onChange={(event) => change({ focalX: Number(event.target.value) })} disabled={busy} /></label><label>Vertical focus<input type="range" min={0} max={100} value={selected.focalY} onChange={(event) => change({ focalY: Number(event.target.value) })} disabled={busy} /></label><label>Display order<input type="number" min={1} max={slides.length} value={selectedIndex + 1} onChange={(event) => { const order = Number(event.target.value); if (order >= 1 && order <= slides.length) move(selectedIndex, order - 1); }} disabled={busy} /></label></div><div className="slide-delete-row">{deleting ? <><span>Delete this slide from the draft?</span><button className="button button-danger" onClick={remove} disabled={busy}>Delete slide</button><button className="text-button" onClick={() => setDeleting(false)}>Keep slide</button></> : <button className="text-button photo-remove" onClick={() => setDeleting(true)} disabled={busy}><Trash2 size={14} />Delete slide</button>}</div></section><section className="studio-preview"><div className="section-heading standalone-heading"><h2><Eye size={16} />Before it goes live</h2><span>Preview · changes are unpublished</span></div><HeroCarousel key={`${selected.id}-preview`} previewSlides={[selected]} /></section></> : <div className="panel empty-state"><ImagePlus size={30} /><h3>A little room for a new story.</h3><p>Add your first slide. The overview uses a fallback banner while there are no enabled published slides.</p><button className="button button-primary" onClick={add}><Plus size={15} />Add a slide</button></div>}</div></div>}
  </>;
}

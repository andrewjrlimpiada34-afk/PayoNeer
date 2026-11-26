"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Clock3, Eye, FileStack, History, Images, RefreshCw, ShieldCheck } from "lucide-react";
import { HeroCarousel } from "@/components/hero-carousel";
import { PageHeading } from "@/components/ui";
import { APPEARANCE_EVENT, loadLocalCarousel } from "@/lib/local-appearance";
import { publishedSlides } from "@/lib/carousel";
import { useAdminWorkspace } from "./admin-shell";
import type { AdminOverview, PublishingEvent } from "@/types/admin";

function dateTime(date: string | null) {
  if (!date) return "Not published yet";
  return new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" }).format(new Date(date));
}

function useOverview() {
  const { local } = useAdminWorkspace();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;
    setLoading(true); setError(""); setData(null);
    async function load() {
      try {
        let result: AdminOverview;
        if (local) result = { configuration: await loadLocalCarousel(), history: [] };
        else {
          const response = await fetch("/api/admin/overview", { cache: "no-store", signal: controller.signal });
          const body = await response.json();
          if (!response.ok) throw new Error(body.error || "Administrator data could not be loaded.");
          result = body;
        }
        if (mounted) setData(result);
      } catch (failure) { if (mounted) setError(failure instanceof Error ? failure.message : "Administrator data could not be loaded."); }
      finally { if (mounted) setLoading(false); }
    }
    void load();
    return () => { mounted = false; controller.abort(); };
  }, [local, version]);
  useEffect(() => {
    const update = () => setVersion((value) => value + 1);
    window.addEventListener(APPEARANCE_EVENT, update);
    return () => window.removeEventListener(APPEARANCE_EVENT, update);
  }, []);
  return { data, error, loading, reload: () => setVersion((value) => value + 1) };
}

function ActivityList({ events }: { events: PublishingEvent[] }) {
  const { account, local } = useAdminWorkspace();
  if (!events.length) return <div className="admin-empty"><History size={25} /><strong>{local ? "Shared history starts after connection" : "No publishing activity yet"}</strong><p>{local ? "Local preview keeps the current draft and published snapshot. Account-attributed history is recorded in the connected workspace." : "Save a draft or publish your first carousel to start the revision history."}</p></div>;
  return <ol className="admin-activity-list">{events.map((event) => <li key={event.revision}><span className={`admin-activity-icon ${event.published ? "is-published" : ""}`}>{event.published ? <Check size={16} /> : <FileStack size={16} />}</span><div><strong>{event.published ? "Carousel published" : "Draft saved"}</strong><p>Revision {event.revision} · {event.actor_id === account?.id ? "You" : event.actor_id ? "Administrator" : "Former administrator"}</p></div><time dateTime={event.created_at}>{dateTime(event.created_at)}</time></li>)}</ol>;
}

export function AdminDashboard() {
  const { account, local } = useAdminWorkspace();
  const { data, error, loading, reload } = useOverview();
  const configuration = data?.configuration;
  const liveSlides = configuration ? publishedSlides(configuration) : [];
  const changed = configuration ? JSON.stringify(configuration.slides.filter((slide) => slide.active)) !== JSON.stringify(configuration.published ?? []) : false;
  return <>
    <PageHeading eyebrow="ADMINISTRATOR OVERVIEW" title="Your campus. Your control." description={`Welcome back, ${account?.displayName ?? "administrator"}. Manage the content that welcomes your college community.`} action={<Link href="/admin/carousel" className="button button-primary"><Images size={17} />Manage carousel<ArrowUpRight size={16} /></Link>} />
    <div className="admin-overview-toolbar"><span><ShieldCheck size={15} />{local ? "Browser preview" : "Administrator access verified"}</span><button className="text-button" onClick={reload} disabled={loading}><RefreshCw size={14} />{loading ? "Refreshing…" : "Refresh overview"}</button></div>
    {error && <div className="studio-error" role="alert">{error}<button className="text-button" onClick={reload}>Try again</button></div>}
    {loading && <div className="workspace-loading" role="status">Loading administrator overview…</div>}
    {data && configuration && <>
      <div className="admin-metrics">{[
        { label: "Published banners", value: configuration.published?.filter((slide) => slide.active).length ?? 0, detail: configuration.published === null ? "Default banners are on display" : "Enabled in the published snapshot", icon: Eye },
        { label: "Slides in draft", value: configuration.slides.length, detail: `${configuration.slides.filter((slide) => slide.active).length} enabled · 10 slide maximum`, icon: Images },
        { label: "Saved revisions", value: configuration.revision, detail: local ? "Saved in this browser" : "Recorded by the publishing service", icon: FileStack },
        { label: "Workspace access", value: local ? "Preview" : "Admin", detail: local ? "Local changes only" : "Protected administrator role", icon: ShieldCheck },
      ].map(({ label, value, detail, icon: Icon }) => <article className="panel admin-metric" key={label}><div><span>{label}</span><strong>{typeof value === "number" ? String(value).padStart(2, "0") : value}</strong><p>{detail}</p></div><span className="admin-metric-icon"><Icon size={21} /></span></article>)}</div>
      <div className="admin-dashboard-grid"><div className="admin-dashboard-primary"><section className="panel admin-content-card"><div className="admin-card-heading"><div><p className="eyebrow">CONTENT & APPEARANCE</p><h2>Make a great first impression.</h2><p>Create banners, refine your message, and publish when it feels right.</p></div><span className="admin-large-icon"><Images size={30} strokeWidth={1.5} /></span></div><div className="admin-publishing-state"><span className={`admin-state-dot ${changed ? "has-changes" : ""}`} /><strong>{changed ? "Draft ready to review" : "Published content is up to date"}</strong><span>Last published: {dateTime(configuration.publishedAt)}</span></div><div className="admin-card-actions"><Link href="/admin/carousel" className="button button-primary">Open carousel studio<ArrowRight size={15} /></Link><Link href="/?view=student" className="text-link">View student home<ArrowUpRight size={15} /></Link></div></section>
        <section className="admin-live-preview"><div className="admin-section-heading"><h2><Eye size={17} />Currently on the overview</h2><span>{configuration.published === null || !configuration.published.some((slide) => slide.active) ? "Default fallback" : "Published snapshot"}</span></div><HeroCarousel previewSlides={liveSlides} /></section>
      </div><aside className="admin-dashboard-secondary"><section className="panel admin-history-panel"><div className="admin-section-heading"><h2>Recent activity</h2><History size={17} /></div><ActivityList events={data.history.slice(0, 5)} /><Link href="/admin/activity" className="panel-bottom-link">View publishing history<ArrowRight size={15} /></Link></section><section className="panel admin-workspace-status"><span className="admin-metric-icon"><ShieldCheck size={21} /></span><h2>A dedicated admin workspace</h2><p>You manage shared banners and publishing history here. Student and faculty consultation management will connect as their backend workflows are added.</p><Link href="/admin/account" className="text-link">Manage your account<ArrowRight size={14} /></Link></section></aside></div>
    </>}
  </>;
}

export function AdminActivity() {
  const { data, error, loading, reload } = useOverview();
  return <><PageHeading eyebrow="PUBLISHING RECORD" title="Every change, accounted for." description="Review the latest 50 saved carousel revisions. All times are shown in Philippine time." action={<button className="button button-secondary" onClick={reload} disabled={loading}><RefreshCw size={16} />Refresh history</button>} />{error && <div className="studio-error" role="alert">{error}</div>}{loading ? <div className="workspace-loading" role="status">Loading publishing history…</div> : data && <section className="panel admin-history-full"><div className="admin-section-heading"><h2>Publishing history</h2><span><Clock3 size={14} />Asia/Manila</span></div><ActivityList events={data.history} /></section>}</>;
}

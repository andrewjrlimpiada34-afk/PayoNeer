"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, CheckCheck, CircuitBoard, Network, NotebookPen } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { HeroCarousel } from "@/components/hero-carousel";
import { Avatar, StatusBadge } from "@/components/ui";
import { faculty } from "@/lib/demo-data";
import { formatDate, formatTime } from "@/lib/dates";

const categories = [
  { label: "Thesis", query: "Thesis", icon: NotebookPen },
  { label: "Electronics", query: "Circuit", icon: CircuitBoard },
  { label: "Research", query: "Research", icon: Network },
];

export function MobileHome() {
  const { state } = useDemo();
  const recent = [...state.consultations].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 2);

  return <div className="mobile-home">
    <h1 className="sr-only">Your consultation workspace</h1>
    <div className="mobile-home-carousel"><HeroCarousel /></div>
    <section className="mobile-categories" aria-labelledby="mobile-categories-heading">
      <h2 id="mobile-categories-heading">Categories</h2>
      <div className="mobile-category-grid">{categories.map(({ label, query, icon: Icon }) => <Link key={label} href={`/faculty?q=${encodeURIComponent(query)}`}><Icon size={37} strokeWidth={1.25} /><span>{label}</span></Link>)}</div>
      <Link className="mobile-book-button" href="/consultations/new">Book a consultation<ArrowRight size={16} /></Link>
    </section>
    <section className="mobile-recent" aria-labelledby="mobile-recent-heading">
      <div className="mobile-section-title"><h2 id="mobile-recent-heading">Recent consultations</h2><Link href="/consultations">View all<ArrowRight size={14} /></Link></div>
      <div className="mobile-recent-list">{recent.length ? recent.map((session) => {
        const person = faculty.find((item) => item.id === session.facultyId);
        if (!person) return null;
        return <Link className="mobile-consultation-card" key={session.id} href={`/consultations/${session.id}`}><Avatar person={person} /><div className="mobile-consultation-copy"><h3>{person.name}</h3><p>{session.title}</p><div className="mobile-consultation-meta"><StatusBadge status={session.status} /><span><CalendarDays size={11} />{session.date ? `${formatDate(session.date)} · ${formatTime(session.time)}` : "Awaiting a time"}</span></div></div></Link>;
      }) : <p className="mobile-empty">Your conversations will appear here. Book a consultation to get started.</p>}</div>
    </section>
    <div className="mobile-home-shortcuts"><Link href="/tasks"><CheckCheck size={16} />My tasks<ArrowRight size={13} /></Link><Link href="/resources"><BookOpen size={16} />Guides<ArrowRight size={13} /></Link></div>
    <p className="mobile-demo-note">Demo workspace · Sample records saved in this browser</p>
  </div>;
}

"use client";

import Link from "next/link";
import { HeroCarousel } from "@/components/hero-carousel";
import { MobileHome } from "./mobile-home";
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, CheckCheck, Clock3, Compass, MapPin, Plus } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { Avatar, ConsultationRow, FacultyCard, LoadingWorkspace, TaskRow } from "@/components/ui";
import { faculty } from "@/lib/demo-data";
import { addDays, formatDate, formatTime, sessionEnd, todayInManila } from "@/lib/dates";

export function Dashboard() {
  const { state, ready, toggleTask } = useDemo();
  if (!ready) return <LoadingWorkspace />;
  const today = todayInManila();
  const upcoming = state.consultations.filter((item) => ["Approved", "Pending"].includes(item.status) && item.date && item.date >= today).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const next = upcoming.find((item) => item.status === "Approved");
  const nextFaculty = faculty.find((person) => person.id === next?.facultyId);
  const pending = state.consultations.filter((item) => ["Pending", "Waitlisted"].includes(item.status)).length;
  const openTasks = state.tasks.filter((task) => !task.completed);
  const completed = state.consultations.filter((item) => item.status === "Completed").length;
  const day = new Date(`${today}T12:00:00+08:00`).getUTCDay();
  const weekStart = addDays(today, -((day + 6) % 7));

  return <>
    <div className="desktop-dashboard">
    <div className="dashboard-greeting"><div><p className="eyebrow">A LITTLE GUIDANCE GOES A LONG WAY</p><h1>Hello, {state.profile.name.split(" ")[0] || "there"}<span className="greeting-dot">.</span></h1><p className="page-description">Let’s make room for your next breakthrough.</p></div><span className="date-chip"><CalendarDays size={16} />{formatDate(today, { weekday: "long", month: "long", day: "numeric" })}</span></div>
    </div>
    <div className="mobile-home-carousel"><HeroCarousel /></div>
    <MobileHome />
    <div className="desktop-dashboard">
    <div className="stats-grid">{[
      { title: "Upcoming consultations", value: upcoming.length, detail: "A step closer to clarity", icon: CalendarDays, tone: "green" },
      { title: "Awaiting a response", value: pending, detail: "Your requests are on their way", icon: Clock3, tone: "amber" },
      { title: "Tasks to work on", value: openTasks.length, detail: "Small steps, real progress", icon: CheckCheck, tone: "blue" },
      { title: "Conversations completed", value: completed, detail: "Guidance worth keeping", icon: BookOpen, tone: "rose" },
    ].map((stat) => <article className="stat-card" key={stat.title}><div><p>{stat.title}</p><strong>{String(stat.value).padStart(2, "0")}</strong><span>{stat.detail}</span></div><span className={`stat-icon stat-${stat.tone}`}><stat.icon size={20} strokeWidth={1.6} /></span></article>)}</div>
    <div className="dashboard-columns"><div className="dashboard-left"><section className="panel"><div className="section-heading"><div><h2>Your consultations</h2><p>A quick look at what’s coming up.</p></div><Link href="/consultations/samples" className="text-link">View all<ArrowRight size={15} /></Link></div><div className="consultation-list">{upcoming.length > 0 ? upcoming.slice(0, 3).map((session) => <ConsultationRow key={session.id} session={session} />) : <div className="inline-empty">Your schedule has room for a new conversation.</div>}</div><Link href="/consultations/new" className="panel-bottom-link"><Plus size={15} />Start a new conversation <ArrowUpRight size={15} /></Link></section>
    <section><div className="section-heading standalone-heading"><div><h2>Find your kind of guidance</h2><p>A good conversation starts with the right person.</p></div><Link href="/faculty" className="text-link">Explore faculty<ArrowRight size={15} /></Link></div><div className="faculty-grid dashboard-faculty">{faculty.slice(0, 3).map((person) => <FacultyCard key={person.id} person={person} />)}</div></section>
    <div className="tip-card"><span className="tip-icon"><Compass size={24} strokeWidth={1.5} /></span><div><h3>A little preparation goes a long way.</h3><p>Bring your questions, share your progress, and know what you’d like to work through.</p></div><Link href="/resources" aria-label="Read consultation preparation guide"><ArrowUpRight size={22} /></Link></div></div>
    <div className="dashboard-right"><section className="panel next-session"><div className="section-heading"><h2>On your calendar</h2><CalendarDays size={17} className="muted" /></div><div className="calendar-month">{formatDate(today, { month: "long", year: "numeric", day: undefined })}<span className="small muted">This week</span></div><div className="week-strip">{Array.from({ length: 7 }, (_, index) => { const date = addDays(weekStart, index); const hasSession = upcoming.some((session) => session.date === date); return <div key={date} className={`week-day ${date === today ? "week-today" : ""}`}><span>{formatDate(date, { weekday: "narrow", month: undefined, day: undefined })}</span><strong>{Number(date.slice(-2))}</strong><i className={hasSession ? "has-session" : ""} /></div>; })}</div>{next && nextFaculty ? <div className="next-session-content"><span className="next-label"><span />NEXT CONFIRMED SESSION</span><h3>{next.title}</h3><div className="next-faculty"><Avatar person={nextFaculty} small /><div><strong>{nextFaculty.name}</strong><span>{nextFaculty.role}</span></div></div><p className="next-meta"><Clock3 size={14} />{formatDate(next.date)} · {formatTime(next.time)} – {sessionEnd(next.time)}</p><p className="next-meta"><MapPin size={14} />{nextFaculty.office}</p><Link href={`/consultations/${next.id}`} className="button button-secondary button-full">View consultation<ArrowUpRight size={15} /></Link></div> : <div className="inline-empty">Your next confirmed session will appear here.</div>}</section><section className="panel dashboard-tasks"><div className="section-heading"><h2>A little progress</h2><span className="count-chip">{openTasks.length} to do</span></div>{openTasks.slice(0, 2).map((task) => <TaskRow key={task.id} task={task} onToggle={() => toggleTask(task.id)} />)}{openTasks.length === 0 && <div className="inline-empty">All caught up. Nice work.</div>}<Link href="/tasks" className="panel-bottom-link">See all your tasks<ArrowRight size={15} /></Link></section></div></div>
    </div>
  </>;
}

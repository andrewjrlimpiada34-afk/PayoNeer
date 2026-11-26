"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CurrentUserAvatar } from "@/components/profile-avatar";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, Check, CheckCheck, Clock3, Info, MessageSquare, Plus, Search, Send } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { Avatar, AvailabilityBadge, ConsultationRow, EmptyState, LoadingWorkspace, PageHeading, SessionMeta, StatusBadge, TaskRow } from "@/components/ui";
import { faculty } from "@/lib/demo-data";
import { formatDate, formatTime, nextWeekday, todayInManila } from "@/lib/dates";
import { availableDemoSlots } from "@/services/demo-booking";
import type { Consultation } from "@/types/domain";

export function Consultations() {
  const { state, ready } = useDemo();
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  if (!ready) return <LoadingWorkspace />;
  const today = todayInManila();
  const filtered = state.consultations.filter((item) => {
    const matchesFilter = filter === "All" || (filter === "Upcoming" ? ["Pending", "Approved"].includes(item.status) && !!item.date && item.date >= today : filter === "Pending" ? ["Pending", "Waitlisted"].includes(item.status) : item.status === filter);
    const name = faculty.find((person) => person.id === item.facultyId)?.name;
    return matchesFilter && `${item.title} ${name} ${item.id}`.toLowerCase().includes(query.toLowerCase().trim());
  });
  return <><PageHeading eyebrow="EVERY CONVERSATION COUNTS" title="Sample consultations" description="These practice requests are saved to your account in this browser." action={<Link className="button button-primary" href="/consultations/new?view=sample"><Plus size={17} />New sample request</Link>} /><section className="panel consultation-page-panel"><div className="list-toolbar"><div className="filter-tabs" aria-label="Filter consultations">{["All", "Upcoming", "Pending", "Completed", "Cancelled"].map((tab) => <button key={tab} aria-pressed={filter === tab} className={filter === tab ? "tab-active" : ""} onClick={() => setFilter(tab)}>{tab}{tab === "All" && <span>{state.consultations.length}</span>}</button>)}</div><label className="search-field compact-search"><Search size={16} /><input aria-label="Search consultations" placeholder="Search consultations…" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>{filtered.length ? <div className="consultation-list">{filtered.map((session) => <ConsultationRow key={session.id} session={session} />)}</div> : <EmptyState title="Nothing here yet" description="Try a different filter, or start a new conversation with your faculty." action={<Link className="button button-secondary" href="/consultations/new?view=sample">Find a time to talk<ArrowRight size={15} /></Link>} />}</section><div className="context-note"><Info size={16} /><span>All session times are shown in Philippine time (Asia/Manila). A pending request still needs faculty approval.</span></div></>;
}

export function NewConsultation({ initialFaculty = "" }: { initialFaculty?: string }) {
  const router = useRouter();
  const { state, ready, book } = useDemo();
  const [facultyId, setFacultyId] = useState(initialFaculty || faculty[0].id);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [title, setTitle] = useState("");
  const [concern, setConcern] = useState("");
  const [mode, setMode] = useState<Consultation["mode"]>("Face-to-face");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submitted = useRef(false);
  if (!ready) return <LoadingWorkspace />;
  const person = faculty.find((item) => item.id === facultyId);
  const waitlist = person?.availability === "waitlist";
  const slots = availableDemoSlots(date, state.consultations);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (submitted.current) return;
    submitted.current = true;
    const result = book({ facultyId, date, time, title, concern, mode });
    if ("error" in result) {
      setError(result.error);
      submitted.current = false;
      return;
    }
    setSubmitting(true);
    router.push(`/consultations/${result.id}`);
  }

  return <><Link className="back-link" href="/consultations/samples"><ArrowLeft size={16} />Back to sample consultations</Link><PageHeading eyebrow="A QUESTION IS A GOOD START" title="Request a sample consultation" description="Tell us who you’d like to meet and what’s on your mind." /><form className="detail-columns booking-form" onSubmit={submit}><div className="form-sections"><section className="panel content-panel"><h2><span className="step-number">01</span>Find the right person</h2><label className="field-label" htmlFor="faculty">Faculty member</label><select id="faculty" className="form-input" value={facultyId} required onChange={(event) => { setFacultyId(event.target.value); setTime(""); setError(""); }}><option value="" disabled>Select a faculty member</option>{faculty.map((item) => <option key={item.id} value={item.id} disabled={item.availability === "unavailable"}>{item.name} · {item.program}{item.availability === "waitlist" ? " (waitlist)" : ""}{item.availability === "unavailable" ? " (unavailable)" : ""}</option>)}</select>{person && <div className="selected-faculty"><Avatar person={person} small /><div><strong>{person.name}</strong><span>{person.expertise.join(" · ")}</span></div><AvailabilityBadge person={person} /></div>}</section><section className="panel content-panel"><h2><span className="step-number">02</span>{waitlist ? "Join the conversation queue" : "Choose a time to talk"}</h2>{waitlist ? <p className="notice">This faculty member is accepting waitlist requests. Your request will have no reserved date or time until a slot is offered and accepted.</p> : <><div className="form-two-columns"><div><label className="field-label" htmlFor="date">Preferred date</label><input id="date" type="date" className="form-input" min={nextWeekday(todayInManila())} value={date} required onChange={(event) => { setDate(event.target.value); setTime(""); setError(""); }} /></div><div><label className="field-label" htmlFor="mode">Session mode</label><select id="mode" className="form-input" value={mode} onChange={(event) => setMode(event.target.value as Consultation["mode"])}><option>Face-to-face</option><option>Online</option></select></div></div><fieldset className="slot-fieldset"><legend className="field-label">Available times <span>· 30 minutes · Philippine time</span></legend>{!date ? <p className="field-help">Select a date to see the sample consultation slots.</p> : slots.length > 0 ? <div className="time-slots">{slots.map((slot) => <label className={`time-slot ${time === slot ? "time-slot-selected" : ""}`} key={slot}><input type="radio" name="time" value={slot} checked={time === slot} onChange={() => setTime(slot)} required />{formatTime(slot)}{time === slot && <Check size={13} />}</label>)}</div> : <p className="notice">No sample slots on this date. Choose a future weekday with room in your schedule.</p>}</fieldset></>}</section><section className="panel content-panel"><h2><span className="step-number">03</span>Share a little context</h2><label className="field-label" htmlFor="title">What would you like to discuss?</label><input id="title" className="form-input" placeholder="e.g. Thesis proposal and research direction" value={title} onChange={(event) => setTitle(event.target.value)} minLength={5} maxLength={120} required /><label className="field-label" htmlFor="concern">Tell your faculty member a little more</label><textarea id="concern" className="form-input" rows={5} placeholder="Share the question, challenge, or idea you’d like to work through. A little detail helps your faculty member prepare." value={concern} onChange={(event) => setConcern(event.target.value)} minLength={20} maxLength={3000} required /><p className="field-help">At least 20 characters. Keep related documents ready for your conversation.</p></section></div><aside className="panel content-panel booking-summary"><span className="summary-icon"><CalendarDays size={24} strokeWidth={1.5} /></span><h2>Your next step</h2><p>A little guidance can make a big difference.</p><dl className="summary-list"><div><dt>Faculty</dt><dd>{person?.name ?? "Choose a faculty member"}</dd></div><div><dt>Date</dt><dd>{waitlist ? "To be offered" : date ? formatDate(date, { month: "long", day: "numeric", year: "numeric" }) : "Choose a date"}</dd></div><div><dt>Time</dt><dd>{waitlist ? "Waitlist · no reserved slot" : time ? `${formatTime(time)} · 30 minutes` : "Choose a time"}</dd></div><div><dt>Mode</dt><dd>{mode}</dd></div></dl>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary button-full" type="submit" disabled={submitting || !person || person.availability === "unavailable"}>{submitting ? "Creating request…" : waitlist ? "Join the waitlist" : "Send consultation request"}<ArrowRight size={16} /></button><p className="small muted summary-disclaimer">This creates a sample request in this browser. Faculty approval is needed before a session is confirmed.</p><div className="preparation-tip"><Info size={16} /><p>Be specific, come prepared, and leave a little room for new ideas.</p></div></aside></form></>;
}

export function ConsultationDetail({ id }: { id: string }) {
  const { state, ready, cancel, addMessage, toggleTask } = useDemo();
  const [message, setMessage] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  if (!ready) return <LoadingWorkspace />;
  const session = state.consultations.find((item) => item.id === id);
  if (!session) return <EmptyState title="Consultation not found" description="This record may have been removed when the sample workspace was reset." action={<Link className="button button-primary" href="/consultations/samples">Back to sample consultations</Link>} />;
  const person = faculty.find((item) => item.id === session.facultyId)!;
  const canDiscuss = ["Pending", "Approved"].includes(session.status);
  const canCancel = ["Pending", "Approved", "Waitlisted"].includes(session.status);
  const tasks = state.tasks.filter((item) => item.consultationId === id);

  function send(event: FormEvent) {
    event.preventDefault();
    addMessage(id, message);
    setMessage("");
  }

  return <><Link className="back-link" href="/consultations/samples"><ArrowLeft size={16} />Back to sample consultations</Link><div className="page-heading consultation-detail-heading"><div><p className="eyebrow">{session.id} · INDIVIDUAL CONSULTATION</p><h1>{session.title}</h1><p className="page-description">Your conversation with {person.name}.</p></div><StatusBadge status={session.status} /></div><div className="detail-columns"><div className="form-sections"><section className="panel content-panel"><h2>The conversation starts here</h2><p className="concern-text">{session.concern}</p><div className="request-created"><Clock3 size={14} />Requested {formatDate(session.createdAt.slice(0, 10), { month: "long", day: "numeric", year: "numeric" })}</div></section>{session.feedback && <section className="panel content-panel feedback-panel"><h2><CheckCheck size={20} />Feedback & next steps</h2><p>{session.feedback}</p>{tasks.map((task) => <TaskRow key={task.id} task={task} onToggle={() => toggleTask(task.id)} />)}</section>}<section className="panel content-panel discussion-panel"><h2><MessageSquare size={19} />A little more clarity</h2><p className="small muted">Keep questions and clarifications together in this conversation.</p><div className="discussion-messages">{session.messages.length === 0 && <p className="discussion-empty">No messages yet.{canDiscuss && " Add a question or share a little more context."}</p>}{session.messages.map((item) => <div key={item.id} className={`message message-${item.author}`}>{item.author === "student" ? <CurrentUserAvatar small /> : <Avatar person={person} small />}<div><strong>{item.author === "faculty" ? person.name : `${state.profile.name} (you)`}</strong><p>{item.body}</p></div></div>)}</div>{canDiscuss ? <form className="message-form" onSubmit={send}><label htmlFor="message" className="sr-only">Your message</label><textarea id="message" placeholder="Share a question or clarification…" rows={2} value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} required /><button className="button button-primary" disabled={!message.trim()} type="submit"><Send size={15} /><span>Send</span></button></form> : <p className="notice">{session.status === "Waitlisted" ? "Discussion opens when a consultation time is offered." : "This discussion is read-only. Your conversation remains available here."}</p>}</section></div><aside className="panel content-panel booking-summary"><h2>Consultation details</h2><div className="detail-faculty"><Avatar person={person} /><div><Link href={`/faculty/${person.id}`}>{person.name}</Link><span>{person.program}</span></div></div><SessionMeta session={session} /><p className="notice">{session.status === "Approved" ? "Your sample appointment is confirmed. Bring your questions and related materials." : session.status === "Pending" ? "Your request is pending faculty review. The requested time is held in this demo." : session.status === "Waitlisted" ? "You are on the sample waitlist. No appointment is reserved yet." : session.status === "Completed" ? "This consultation is complete. You can keep working on your assigned tasks." : "This request is closed."}</p>{canCancel && (confirmCancel ? <div className="cancel-confirm"><p>Cancel this sample request?</p><button className="button button-danger button-full" onClick={() => { cancel(id); setConfirmCancel(false); }}>Yes, cancel request</button><button className="text-button" onClick={() => setConfirmCancel(false)}>Keep my request</button></div> : <button className="button button-secondary button-full" onClick={() => setConfirmCancel(true)}>Cancel request</button>)}</aside></div></>;
}

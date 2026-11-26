import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3, MapPin } from "lucide-react";
import type { Faculty, Consultation, Task } from "@/types/domain";
import { faculty } from "@/lib/demo-data";
import { formatDate, formatTime, todayInManila } from "@/lib/dates";
import { ProfileAvatar } from "./profile-avatar";

export function Avatar({ person, small = false }: { person: Faculty; small?: boolean }) {
  return <ProfileAvatar name={person.name} initials={person.initials} reference={person.avatarUrl} small={small} />;
}

export function AvailabilityBadge({ person }: { person: Faculty }) {
  const labels = { available: "Available", waitlist: "Accepting waitlist", unavailable: "Unavailable" };
  return <span className={`availability availability-${person.availability}`}><span />{labels[person.availability]}</span>;
}

export function StatusBadge({ status }: { status: Consultation["status"] }) {
  return <span className={`status status-${status.toLowerCase()}`}><span />{status}</span>;
}

export function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div>{action}</div>;
}

export function FacultyCard({ person }: { person: Faculty }) {
  return <article className="faculty-card"><div className="faculty-card-top"><Avatar person={person} /><AvailabilityBadge person={person} /></div><h3>{person.name}</h3><p className="muted small">{person.role}</p><p className="faculty-program">{person.program}</p><div className="tags">{person.expertise.slice(0, 2).map((tag) => <span key={tag}>{tag}</span>)}</div><Link href={`/faculty/${person.id}`} className="faculty-link">View profile <ArrowUpRight size={16} /></Link></article>;
}

export function ConsultationRow({ session }: { session: Consultation }) {
  const person = faculty.find((item) => item.id === session.facultyId)!;
  return <Link href={`/consultations/${session.id}`} className="consultation-row"><Avatar person={person} small /><div className="consultation-row-main"><h3>{session.title}</h3><p>{person.name} <span className="dot-separator">·</span> {session.mode}</p></div><div className="consultation-row-date"><span>{formatDate(session.date)}</span><small>{formatTime(session.time)}</small></div><StatusBadge status={session.status} /><ArrowUpRight size={17} className="row-arrow" /></Link>;
}

export function TaskRow({ task, onToggle }: { task: Task; onToggle: () => void }) {
  const overdue = !task.completed && task.dueDate < todayInManila();
  return <div className={`task-row ${task.completed ? "task-completed" : ""}`}><input type="checkbox" checked={task.completed} onChange={onToggle} aria-label={`Mark ${task.title} ${task.completed ? "incomplete" : "complete"}`} /><div><span className="task-title">{task.title}</span><p className="small muted">{task.detail}</p><span className={`task-date ${overdue ? "overdue" : ""}`}><CalendarDays size={12} />{overdue ? "Overdue · " : "Due "}{formatDate(task.dueDate)}</span></div></div>;
}

export function SessionMeta({ session }: { session: Consultation }) {
  const person = faculty.find((item) => item.id === session.facultyId)!;
  return <div className="session-meta"><span><CalendarDays size={16} />{formatDate(session.date, { weekday: "short", month: "long", day: "numeric" })}</span><span><Clock3 size={16} />{formatTime(session.time)} {session.time && "· 30 minutes"}</span><span><MapPin size={16} />{session.mode === "Face-to-face" ? person.office : "Online · meeting details from faculty"}</span></div>;
}

export function LoadingWorkspace() {
  return <div className="workspace-loading" role="status"><span className="loading-mark" />Loading your workspace…</div>;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="empty-state"><CalendarDays size={30} strokeWidth={1.5} /><h3>{title}</h3><p>{description}</p>{action}</div>;
}

"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ProfileImageEditor } from "@/components/profile-image-editor";
import { AppearanceSettings } from "@/features/account/appearance-settings";
import { ArrowRight, BookOpen, Check, CheckCheck, CircleHelp, ClipboardList, Compass, Lightbulb, RefreshCcw, ShieldCheck } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { EmptyState, LoadingWorkspace, PageHeading, TaskRow } from "@/components/ui";

export function Tasks() {
  const { state, ready, toggleTask } = useDemo();
  const [filter, setFilter] = useState("To do");
  if (!ready) return <LoadingWorkspace />;
  const tasks = state.tasks.filter((task) => filter === "All" || (filter === "Completed" ? task.completed : !task.completed));
  const done = state.tasks.filter((task) => task.completed).length;
  return <><PageHeading eyebrow="SMALL STEPS. REAL PROGRESS." title="A little progress, every day." description="Keep your faculty’s recommendations close and your next steps clear." /><div className="task-progress panel"><span className="summary-icon"><CheckCheck size={25} /></span><div><strong>{done} of {state.tasks.length} next steps completed</strong><p>Every check is a step forward.</p></div><progress max={state.tasks.length || 1} value={done} aria-label="Task completion" /></div><section className="panel tasks-page-panel"><div className="list-toolbar"><div className="filter-tabs">{["To do", "Completed", "All"].map((tab) => <button aria-pressed={filter === tab} className={filter === tab ? "tab-active" : ""} onClick={() => setFilter(tab)} key={tab}>{tab}</button>)}</div></div>{tasks.length ? tasks.map((task) => <div className="full-task" key={task.id}><TaskRow task={task} onToggle={() => toggleTask(task.id)} /><Link href={`/consultations/${task.consultationId}`} className="text-link">View consultation<ArrowRight size={14} /></Link></div>) : <EmptyState title="You’re all caught up" description="Your next steps from faculty consultations will appear here." />}</section></>;
}

export function Resources() {
  return <><PageHeading eyebrow="A LITTLE PREPARATION HELPS" title="Come curious. Leave clearer." description="Simple ways to make the most of every consultation." /><div className="resource-grid">{[
    { icon: Compass, number: "01", title: "Find the right person", body: "Look through faculty expertise and accepted topics. Match your question to someone who can help you move forward.", link: "/faculty", label: "Explore faculty" },
    { icon: ClipboardList, number: "02", title: "Bring a little context", body: "Write a short summary of your concern. Note what you have tried and bring the diagrams, calculations, or draft pages that explain your work.", link: "/consultations/new", label: "Plan a consultation" },
    { icon: Lightbulb, number: "03", title: "Ask specific questions", body: "Choose two or three things you want to understand. A focused conversation gives you practical next steps to work on.", link: "/consultations", label: "Review your conversations" },
    { icon: CheckCheck, number: "04", title: "Keep the progress going", body: "Review your faculty’s feedback after the session, work through your tasks, and bring your progress to the next conversation.", link: "/tasks", label: "See your next steps" },
  ].map((item) => <article className="panel resource-card" key={item.number}><div><span className="resource-icon"><item.icon size={24} strokeWidth={1.5} /></span><span className="resource-number">{item.number}</span></div><h2>{item.title}</h2><p>{item.body}</p><Link href={item.link} className="text-link">{item.label}<ArrowRight size={15} /></Link></article>)}</div><section className="panel content-panel faq-panel"><h2><CircleHelp size={20} />Good to know</h2><details><summary>Does “available” mean my request is automatically approved?</summary><p>No. It means the faculty member is accepting requests. Your chosen time needs faculty approval before it is a confirmed appointment.</p></details><details><summary>What does the yellow waitlist indicator mean?</summary><p>You can leave a request, but no appointment is reserved. A faculty member will need to offer a specific time for you to accept.</p></details><details><summary>What should I do if I cannot attend?</summary><p>Open your consultation and cancel your request as early as possible, so the time can be made available again.</p></details><details><summary>What happens to information in this demo?</summary><p>The profiles and appointments are fictional. Changes stay in this browser on this device. Reset the demo in Settings to start again. Do not enter real personal or confidential academic information.</p></details></section><div className="resource-footer"><BookOpen size={19} /><p>May Tanong? May Patutunguhan. <span>There’s always a next step.</span></p></div></>;
}

export function Settings() {
  const { state, ready, updateProfile, reset } = useDemo();
  const [resetVersion, setResetVersion] = useState(0);
  if (!ready) return <LoadingWorkspace />;
  return <SettingsForm key={resetVersion} profile={state.profile} updateProfile={updateProfile} reset={() => { reset(); setResetVersion((version) => version + 1); }} />;
}

function SettingsForm({ profile, updateProfile, reset }: { profile: { name: string; program: string; year: string }; updateProfile: (profile: { name: string; program: string; year: string }) => void; reset: () => void }) {
  const [name, setName] = useState(profile.name);
  const [program, setProgram] = useState(profile.program);
  const [year, setYear] = useState(profile.year);
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  function save(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    updateProfile({ name: name.trim(), program, year });
    setSaved(true);
  }
  return <><PageHeading eyebrow="YOUR OWN LITTLE SPACE" title="Make yourself at home." description="Update your sample profile and manage this browser’s demo workspace." /><ProfileImageEditor /><AppearanceSettings /><div className="settings-grid"><form className="panel content-panel" onSubmit={save}><h2>Sample student profile</h2><p className="small muted">These details personalize your local preview.</p><label className="field-label" htmlFor="name">Display name</label><input className="form-input" id="name" value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} maxLength={80} required /><label className="field-label" htmlFor="program">Engineering program</label><select className="form-input" id="program" value={program} onChange={(event) => { setProgram(event.target.value); setSaved(false); }}><option value="">Select a program</option>{["Electronics Engineering", "Computer Engineering", "Electrical Engineering", "Civil Engineering", "Mechanical Engineering"].map((item) => <option key={item}>{item}</option>)}</select><label className="field-label" htmlFor="year">Year level</label><select className="form-input" id="year" value={year} onChange={(event) => { setYear(event.target.value); setSaved(false); }}><option value="">Select a year</option>{["1st year", "2nd year", "3rd year", "4th year", "5th year"].map((item) => <option key={item}>{item}</option>)}</select><button className="button button-primary settings-save" type="submit"><Check size={16} />Save profile</button>{saved && <p className="save-message" role="status">Your sample profile was updated.</p>}</form><div className="form-sections"><section className="panel content-panel"><h2><ShieldCheck size={20} />About this workspace</h2><p>A local, interactive starting point for CEng PayoNeer. All faculty profiles and academic records are fictional samples.</p><p className="small muted">Demo changes are stored in this browser. Consultations use sample data. Profile photos and published banners use browser storage in this local preview; verified backend access is prepared separately.</p></section><section className="panel content-panel"><h2><RefreshCcw size={19} />A fresh start</h2><p>Clear practice requests, messages and tasks for this account on this browser. Your practice profile will start again with your account name.</p>{confirmReset ? <><p className="form-error">Reset all sample changes in this browser?</p><button className="button button-danger" onClick={() => { reset(); setConfirmReset(false); }}>Reset demo workspace</button><button className="text-button" onClick={() => setConfirmReset(false)}>Keep my changes</button></> : <button className="button button-secondary" onClick={() => setConfirmReset(true)}>Reset sample data</button>}</section></div></div></>;
}

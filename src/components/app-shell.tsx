"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, Bell, BookOpen, CalendarDays, CheckCheck, ChevronRight, Compass, FlaskConical, Images, LayoutDashboard, Menu, Search, Settings2, X } from "lucide-react";
import { useDemo } from "./demo-provider";
import { useAppearance } from "./appearance-provider";
import { CurrentUserAvatar } from "./profile-avatar";
import { MobileNavigation, MobileHeader } from "./mobile-navigation";

const navigation = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/faculty", label: "Find faculty", icon: Compass },
  { href: "/consultations", label: "My consultations", icon: CalendarDays },
  { href: "/tasks", label: "My tasks", icon: CheckCheck },
  { href: "/resources", label: "Guides & resources", icon: BookOpen },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return <>{children}</>;
  return <StudentShell>{children}</StudentShell>;
}

function StudentShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, ready, storageWarning } = useDemo();
  const { configured, account, error: appearanceError } = useAppearance();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const sidebar = useRef<HTMLElement>(null);
  const visibleNavigation = !configured || account?.roles.includes("admin")
    ? [...navigation, { href: "/admin", label: configured ? "Administration" : "Carousel studio", icon: Images }]
    : navigation;
  const active = visibleNavigation.find((item) => item.href === "/" ? pathname === "/" : pathname.startsWith(item.href));
  const pending = state.consultations.filter((item) => item.status === "Pending").length;
  const displayName = account?.displayName ?? state.profile.name;
  const workspaceName = account?.roles.includes("admin") ? "Administrator workspace" : account?.roles.includes("adviser") ? "Adviser workspace" : account?.roles.some((role) => ["faculty", "professor"].includes(role)) ? "Faculty workspace" : account?.roles.includes("researcher") ? "Researcher workspace" : "Student workspace";

  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenuOpen(false); setNotificationsOpen(false); } };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sidebar.current?.querySelector<HTMLButtonElement>(".mobile-close")?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const elements = sidebar.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      if (!elements?.length) return;
      const first = elements[0], last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", trapFocus);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", trapFocus); if (previousFocus?.isConnected) previousFocus.focus(); };
  }, [menuOpen]);

  function search(event: FormEvent) {
    event.preventDefault();
    router.push(`/faculty?q=${encodeURIComponent(query.trim())}`);
  }

  return <div className="app-root">
    <a href="#main-content" className="skip-link">Skip to content</a>
    {menuOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <aside ref={sidebar} className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <Link href="/" className="brand" onClick={() => setMenuOpen(false)}><span className="brand-mark"><Compass size={24} strokeWidth={1.7} /></span><span><span className="brand-name">PayoNeer<span className="brand-period">.</span></span><span className="brand-caption">ENGINEERING, TOGETHER</span></span></Link>
      <button className="mobile-close icon-button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={20} /></button>
      <Link href="/settings" className="workspace-label" onClick={() => setMenuOpen(false)}><CurrentUserAvatar small /><div><strong>{displayName}</strong><span>{workspaceName}</span></div></Link>
      <p className="nav-label">YOUR WORKSPACE</p>
      <nav aria-label="Main navigation">{visibleNavigation.map((item) => <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className={`nav-item ${active?.href === item.href ? "nav-active" : ""}`} aria-current={active?.href === item.href ? "page" : undefined}><item.icon className="nav-icon" size={19} strokeWidth={1.7} /><span className="nav-item-text">{item.label}</span>{item.href === "/consultations" && ready && pending > 0 && <span className="nav-count">{pending}</span>}</Link>)}</nav>
      <div className="sidebar-bottom"><div className="guidance-card"><span className="guidance-icon"><FlaskConical size={21} strokeWidth={1.5} /></span><h3>A question is a good start.</h3><p>The right guidance can take your ideas further.</p><Link href="/resources" onClick={() => setMenuOpen(false)}>Make the most of it <ArrowUpRight size={15} /></Link></div><Link href="/settings" onClick={() => setMenuOpen(false)} className={`nav-item ${pathname === "/settings" ? "nav-active" : ""}`}><Settings2 className="nav-icon" size={19} /><span className="nav-item-text">Settings</span></Link><div className="institution"><span className="institution-monogram">MSU</span><div><strong>Marinduque State University</strong><span>College of Engineering</span></div></div></div>
    </aside>
    <div className="app-main"><header className="topbar"><div className="breadcrumb"><button className="mobile-menu icon-button" onClick={() => setMenuOpen(true)} aria-expanded={menuOpen} aria-label="Open navigation"><Menu size={22} /></button><span>Workspace</span><ChevronRight size={14} /><strong>{active?.label ?? (pathname === "/settings" ? "Settings" : "Consultation")}</strong></div><div className="topbar-actions"><form className="global-search" onSubmit={search}><Search size={17} /><input aria-label="Search faculty or topics" placeholder="Search faculty or topics…" value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>↵</kbd></form><div className="notification-container"><button className="icon-button notification-button" aria-label="Recent updates" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(!notificationsOpen)}><Bell size={20} /><span className="notification-dot" /></button>{notificationsOpen && <div className="notifications-panel"><strong>Recent updates</strong><p className="small muted">Sample updates in your demo workspace.</p>{state.consultations.slice(0, 3).map((item) => <Link key={item.id} href={`/consultations/${item.id}`} onClick={() => setNotificationsOpen(false)}><span className="update-dot" /><span><strong>{item.title}</strong><small>{item.status}</small></span><ChevronRight size={14} /></Link>)}</div>}</div><span className="topbar-divider" /><Link className="profile-button" href="/settings" aria-label="Open profile settings"><CurrentUserAvatar small /></Link></div></header>
      <div className="demo-strip"><span><FlaskConical size={13} /><strong>Demo workspace</strong><span className="demo-strip-detail">Fictional sample data · changes saved in this browser</span></span><Link href="/settings">Manage demo <ArrowUpRight size={12} /></Link></div>
      {appearanceError && <div className="storage-warning" role="status">{appearanceError}</div>}
      {storageWarning && <div className="storage-warning" role="status">{storageWarning}</div>}
      <MobileHeader onOpenMenu={() => setMenuOpen(true)} menuOpen={menuOpen} />
      <main id="main-content" className="main-content" tabIndex={-1}>{children}</main>
      <MobileNavigation />
      <footer className="app-footer"><span>May Tanong? May Patutunguhan.</span><span>CEng PayoNeer <span>·</span> Made for your next step.</span></footer>
    </div>
  </div>;
}

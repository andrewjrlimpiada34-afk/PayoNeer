"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, Compass, History, Images, LayoutDashboard, LogOut, Menu, ShieldCheck, UserRound, X } from "lucide-react";
import { useAppearance } from "@/components/appearance-provider";
import { ProfileAvatar } from "@/components/profile-avatar";
import type { Account } from "@/types/appearance";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/carousel", label: "Carousel studio", icon: Images },
  { href: "/admin/activity", label: "Publishing history", icon: History },
  { href: "/admin/account", label: "My account", icon: UserRound },
];
const AdminWorkspace = createContext<{ account: Account | null; local: boolean } | null>(null);

export function useAdminWorkspace() {
  const context = useContext(AdminWorkspace);
  if (!context) throw new Error("Administrator workspace is required.");
  return context;
}

export function AdminShell({ account, local, children }: { account: Account | null; local: boolean; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { avatarReference, refresh, error: appearanceError } = useAppearance();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const sidebar = useRef<HTMLElement>(null);
  const active = links.find((link) => link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href));
  const name = account?.displayName ?? "Local administrator";

  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sidebar.current?.querySelector<HTMLButtonElement>(".mobile-close")?.focus();
    function keyboard(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
      if (event.key !== "Tab") return;
      const elements = sidebar.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      if (!elements?.length) return;
      const first = elements[0], last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", keyboard);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", keyboard); if (previousFocus?.isConnected) previousFocus.focus(); };
  }, [menuOpen]);

  async function signOut() {
    setSigningOut(true); setError("");
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST" });
      if (!response.ok) throw new Error("Sign-out failed. Please try again.");
      await refresh();
      router.replace("/sign-in"); router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Sign-out failed."); setSigningOut(false); }
  }

  return <AdminWorkspace.Provider value={{ account, local }}><div className="admin-root">
    <a href="#admin-content" className="skip-link">Skip to admin content</a>
    {menuOpen && <button className="sidebar-backdrop" aria-label="Close admin navigation" onClick={() => setMenuOpen(false)} />}
    <aside ref={sidebar} className={`sidebar admin-sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <Link href="/admin" className="brand" onClick={() => setMenuOpen(false)}><span className="brand-mark"><Compass size={24} /></span><span><span className="brand-name">PayoNeer<span className="brand-period">.</span></span><span className="brand-caption">ADMINISTRATION</span></span></Link>
      <button className="mobile-close icon-button" onClick={() => setMenuOpen(false)} aria-label="Close admin navigation"><X size={21} /></button>
      <div className="admin-workspace-badge"><ShieldCheck size={15} /><span>{local ? "LOCAL ADMIN PREVIEW" : "ADMINISTRATOR WORKSPACE"}</span></div>
      <p className="nav-label">MANAGEMENT</p>
      <nav aria-label="Administrator navigation">{links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`nav-item ${active?.href === href ? "nav-active" : ""}`} aria-current={active?.href === href ? "page" : undefined} onClick={() => setMenuOpen(false)}><Icon size={19} className="nav-icon" /><span className="nav-item-text">{label}</span></Link>)}</nav>
      <div className="admin-sidebar-bottom"><Link href="/?view=student" className="admin-student-preview"><ArrowUpRight size={17} /><span>View student preview</span></Link><div className="admin-sidebar-person"><ProfileAvatar name={name} reference={avatarReference} small /><div><strong>{name}</strong><span>{local ? "Browser preview" : "Administrator"}</span></div></div>{!local && <button className="admin-sign-out" disabled={signingOut} onClick={signOut}><LogOut size={16} />{signingOut ? "Signing out…" : "Sign out"}</button>}</div>
    </aside>
    <div className="admin-main"><header className="admin-topbar"><div><button className="icon-button mobile-menu" aria-label="Open admin navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={22} /></button><span>Administration</span><span className="admin-breadcrumb-divider">/</span><strong>{active?.label ?? "Dashboard"}</strong></div><Link href="/admin/account" className="admin-topbar-account"><span><ShieldCheck size={14} />{local ? "Local preview" : "Admin access"}</span><ProfileAvatar name={name} reference={avatarReference} small /></Link></header>
      <main id="admin-content" className="admin-content" tabIndex={-1}>
        {local && <div className="local-studio-notice"><ShieldCheck size={19} /><div><strong>Local admin preview</strong><p>Changes stay in this browser. Connect Supabase and sign in with an administrator account to manage shared content.</p></div></div>}
        {(error || appearanceError) && <div className="studio-error" role="alert">{error || appearanceError}</div>}
        {children}
      </main>
      <footer className="admin-footer"><span>CEng PayoNeer · Administration</span><span>Marinduque State University</span></footer>
    </div>
    <nav className="admin-mobile-nav" aria-label="Mobile administrator navigation">{links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={active?.href === href ? "page" : undefined}><Icon size={21} /><span>{label === "Publishing history" ? "History" : label === "Carousel studio" ? "Carousel" : label === "My account" ? "Account" : label}</span></Link>)}</nav>
  </div></AdminWorkspace.Provider>;
}

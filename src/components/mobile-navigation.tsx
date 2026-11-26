"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, CircleUserRound, Compass, GraduationCap, House, Menu, Search } from "lucide-react";
import { useAppearance } from "./appearance-provider";
import { useDemo } from "./demo-provider";
import { CurrentUserAvatar } from "./profile-avatar";

const mobileLinks = [
  { href: "/", label: "Home", icon: House },
  { href: "/faculty", label: "Faculty", icon: GraduationCap },
  { href: "/consultations", label: "Appointments", icon: CalendarDays },
  { href: "/settings", label: "Profile", icon: CircleUserRound },
];

export function MobileHeader({ onOpenMenu, menuOpen }: { onOpenMenu: () => void; menuOpen: boolean }) {
  const { state, ready } = useDemo();
  const { account } = useAppearance();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [greeting, setGreeting] = useState("Welcome back!");

  useEffect(() => {
    function updateGreeting() {
      const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", hour: "numeric", hourCycle: "h23" }).format(new Date()));
      setGreeting(hour < 12 ? "Good morning!" : hour < 18 ? "Good afternoon!" : "Good evening!");
    }
    updateGreeting();
    const timer = window.setInterval(updateGreeting, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  function search(event: FormEvent) {
    event.preventDefault();
    router.push(`/faculty?q=${encodeURIComponent(query.trim())}`);
  }

  return <header className="mobile-home-header">
    <div className="mobile-brand-row"><Link href="/" className="mobile-brand"><Compass size={17} />PayoNeer<span>.</span></Link><button type="button" onClick={onOpenMenu} aria-label="Open navigation" aria-expanded={menuOpen}><Menu size={21} /></button></div>
    <div className="mobile-welcome"><Link href="/settings" aria-label="Open profile settings"><CurrentUserAvatar /></Link><div><strong>{greeting}</strong><span>{account?.displayName ?? (ready ? state.profile.name : "Your workspace")}</span></div></div>
    <form className="mobile-quick-search" onSubmit={search} role="search"><input type="search" aria-label="Quick search faculty or topics" placeholder="Quick search" value={query} onChange={(event) => setQuery(event.target.value)} /><button type="submit" aria-label="Search faculty"><Search size={21} /></button></form>
  </header>;
}

export function MobileNavigation() {
  const pathname = usePathname();
  return <nav className="mobile-bottom-nav" aria-label="Mobile navigation">{mobileLinks.map(({ href, label, icon: Icon }) => {
    const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
    return <Link key={href} href={href} className={active ? "mobile-nav-active" : ""} aria-current={active ? "page" : undefined}><span><Icon size={23} strokeWidth={1.6} /></span><span>{label}</span></Link>;
  })}</nav>;
}

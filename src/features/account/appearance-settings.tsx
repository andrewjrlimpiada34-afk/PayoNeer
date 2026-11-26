"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Images, LogOut, ShieldCheck } from "lucide-react";
import { useAppearance } from "@/components/appearance-provider";

export function AppearanceSettings() {
  const { configured, account, refresh } = useAppearance();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setBusy(true);
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST" });
      if (!response.ok) throw new Error("You could not be signed out. Please try again.");
      await refresh(); router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Please try again."); }
    finally { setBusy(false); }
  }
  return <section className="panel appearance-settings-panel"><div><span className="summary-icon">{configured ? <ShieldCheck size={21} /> : <Images size={21} />}</span><div><h2>{configured ? account ? "Your connected account" : "Connect to your account" : "A new perspective for your overview"}</h2><p>{configured ? account ? `${account.displayName} · ${account.roles.join(", ") || "Account member"}` : "Sign in to save your profile photo to your account." : "Try the carousel studio. Drafts and published previews stay in this browser."}</p></div></div><div className="appearance-account-actions">{(!configured || account?.roles.includes("admin")) && <Link className="button button-secondary" href="/admin/carousel">{configured ? "Manage carousel" : "Open carousel studio"}<ArrowUpRight size={15} /></Link>}{configured && (account ? <button className="text-button" onClick={signOut} disabled={busy}><LogOut size={14} />{busy ? "Signing out…" : "Sign out"}</button> : <Link href="/sign-in" className="button button-primary">Sign in</Link>)}{error && <p className="form-error" role="alert">{error}</p>}</div></section>;
}

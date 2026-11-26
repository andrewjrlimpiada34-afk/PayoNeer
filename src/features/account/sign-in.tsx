"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, Compass, LoaderCircle } from "lucide-react";
import { engineeringPrograms, validateRegistration } from "@/lib/registration";
import { safeAuthDestination } from "@/lib/auth-navigation";

const nameFields = [
  { name: "firstName", label: "First Name", autoComplete: "given-name", optional: false, limit: 40 },
  { name: "middleName", label: "Middle Name", autoComplete: "additional-name", optional: true, limit: 40 },
  { name: "lastName", label: "Last Name", autoComplete: "family-name", optional: false, limit: 40 },
  { name: "suffix", label: "Suffix", autoComplete: "honorific-suffix", optional: true, limit: 10 },
];

export function SignIn({ configured, next, initialError = "" }: { configured: boolean; next: string; initialError?: string }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [confirmation, setConfirmation] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const duplicateDialog = useRef<HTMLDialogElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  const registering = mode === "register";

  function changeMode(value: "login" | "register") {
    if (busy) return;
    setMode(value); setError(""); setConfirmation(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !configured) return;
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form.entries());
    const body = registering ? { ...values, yearLevel: Number(form.get("yearLevel")) } : { email: values.email, password: values.password, next };
    if (registering) {
      const validation = validateRegistration(body);
      if (validation.error) { setError(validation.error); return; }
    }
    submitting.current = true; setBusy(true); setError("");
    let navigating = false;
    try {
      const response = await fetch(`/api/auth/${registering ? "register" : "login"}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const result = await response.json();
      if (registering && response.status === 409 && result.code === "email_already_registered") {
        setLoginEmail(String(values.email).trim());
        duplicateDialog.current?.showModal();
        return;
      }
      if (!response.ok) throw new Error(result.error || "Account access could not be completed. Please try again.");
      if (registering && result.requiresEmailConfirmation) { setConfirmation(true); return; }
      navigating = true;
      window.location.assign(safeAuthDestination(result.destination));
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Account access could not be completed."); }
    finally { if (!navigating) { submitting.current = false; setBusy(false); } }
  }

  return <main className="auth-page">
    <header className="auth-brand"><span className="auth-brand-icon"><Compass size={25} strokeWidth={1.7} /></span><div><strong>PayoNeer<span>.</span></strong><span>COLLEGE OF ENGINEERING</span></div></header>
    <section className={`auth-card ${registering ? "auth-card-register" : ""}`} aria-labelledby="auth-heading">
      <div className="auth-mode-switch" role="group" aria-label="Account access"><button type="button" aria-pressed={!registering} onClick={() => changeMode("login")} disabled={busy}>Log in</button><button type="button" aria-pressed={registering} onClick={() => changeMode("register")} disabled={busy}>Sign in</button></div>
      <p className="eyebrow">{registering ? "YOUR NEXT STEP STARTS HERE" : "YOUR ACCOUNT, YOUR WORKSPACE"}</p>
      <h1 id="auth-heading">{confirmation ? "Check your email." : registering ? "Create your account." : "Welcome back."}</h1>
      <p className="auth-description">{confirmation ? "If this email address can be registered, you’ll receive a confirmation link. Open it in this browser to finish setting up your account." : registering ? "Sign in to register as an engineering student." : "Log in to your existing PayoNeer account."}</p>
      {!configured && <p className="auth-notice" role="status">Account access is being set up. Please contact your administrator.</p>}
      {confirmation ? <div className="auth-confirmation" role="status"><p>Already confirmed your email? You can log in with your email address and password.</p><button type="button" className="auth-submit" onClick={() => changeMode("login")}>Go to Log in<ArrowRight size={17} /></button></div> : <form key={mode} onSubmit={submit} aria-busy={busy}>
        <fieldset disabled={busy} className="auth-fields"><legend className="sr-only">{registering ? "Student registration" : "Existing account login"}</legend>
          {registering && <div className="auth-form-grid">{nameFields.map((field) => <div key={field.name}><label htmlFor={field.name}>{field.label}{field.optional && <span> (Optional)</span>}</label><input id={field.name} name={field.name} type="text" autoComplete={field.autoComplete} maxLength={field.limit} required={!field.optional} /></div>)}
            <div className="auth-program"><label htmlFor="program">Program</label><select id="program" name="program" defaultValue="" required><option value="" disabled>Select your program</option>{engineeringPrograms.map((program) => <option key={program} value={program}>{program}</option>)}</select></div>
            <div className="auth-year"><label htmlFor="yearLevel">Year</label><select id="yearLevel" name="yearLevel" defaultValue="" required><option value="" disabled>Select your year</option>{["1st year", "2nd year", "3rd year", "4th year", "5th year"].map((label, index) => <option key={label} value={index + 1}>{label}</option>)}</select></div>
          </div>}
          <div className="auth-field"><label htmlFor="email">Email address</label><input ref={emailField} id="email" name="email" type="email" defaultValue={registering ? "" : loginEmail} autoComplete={registering ? "email" : "username"} maxLength={254} required /></div>
          <div className="auth-field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? 8 : undefined} maxLength={128} required />{registering && <p className="auth-field-help">Use at least 8 characters.</p>}</div>
          {registering && <div className="auth-field"><label htmlFor="confirmPassword">Confirm password</label><input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></div>}
        </fieldset>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={busy || !configured}>{busy ? <><LoaderCircle size={17} className="auth-spinner" />{registering ? "Creating account…" : "Logging in…"}</> : <>{registering ? "Sign in" : "Log in"}<ArrowRight size={17} /></>}</button>
        <p className="auth-mode-hint">{registering ? "Already have an account?" : "New to PayoNeer?"} <button type="button" onClick={() => changeMode(registering ? "login" : "register")} disabled={busy}>{registering ? "Log in" : "Sign in to register"}</button></p>
      </form>}
    </section>
    <dialog ref={duplicateDialog} className="auth-duplicate" aria-labelledby="duplicate-heading"
      aria-describedby="duplicate-help" onClose={() => emailField.current?.focus()}>
      <h2 id="duplicate-heading">Email already registered.</h2>
      <p id="duplicate-help">Log in to your account or register with a different email address.</p>
      <button type="button" className="auth-submit" onClick={() => {
        duplicateDialog.current?.close();
        changeMode("login");
      }}>Log in<ArrowRight size={17} /></button>
      <button type="button" className="auth-edit-email" onClick={() => duplicateDialog.current?.close()}>Use a different email</button>
    </dialog>
    <footer className="auth-footer">May Tanong? May Patutunguhan.<span>Marinduque State University · College of Engineering</span></footer>
  </main>;
}

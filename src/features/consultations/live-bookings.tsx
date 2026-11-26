"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/ui";
import { todayInManila } from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";

type Slot = { id: string; starts_at: string; faculty_id: string; faculty_name: string };
type Booking = Slot & {
  topic: string; concern: string; student_name: string; status: "Pending" | "Approved" | "Declined";
};
export type BookingWorkspace = { slots: Slot[]; requests: Booking[] };

const formatter = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short",
});
const slotTime = (value: string) => formatter.format(new Date(value));

export function LiveBookings({ data, accountId, canTeach, canStudy }: {
  data: BookingWorkspace; accountId: string; canTeach: boolean; canStudy: boolean;
}) {
  const router = useRouter();
  const lock = useRef(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, refresh] = useTransition();
  const [message, setMessage] = useState("");
  const busy = saving || refreshing;
  const ownSlots = data.slots.filter(slot => slot.faculty_id === accountId);
  const options = data.slots.filter(slot => slot.faculty_id !== accountId);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form, (event.nativeEvent as SubmitEvent).submitter);
    const field = (key: string) => String(fields.get(key) ?? "");
    lock.current = true;
    setSaving(true);
    setMessage("");
    try {
      const db = createClient();
      let result;
      let success;
      switch (form.name) {
        case "publish":
          result = await db.rpc("payoneer_publish_slot", { p_start: field("startsAt") + ":00+08:00" });
          success = "Slot published.";
          break;
        case "request":
          result = await db.rpc("payoneer_request_slot", {
            p_slot: field("slot"), p_topic: field("topic"), p_concern: field("concern"),
          });
          success = "Request sent to your faculty member.";
          break;
        case "review":
          result = await db.rpc("payoneer_review_booking", { p_booking: field("booking"), p_decision: field("decision") });
          success = "Decision saved.";
          break;
        default: return;
      }
      if (result.error) {
        const expected = ["22023", "23505", "42501"].includes(result.error.code);
        setMessage(expected ? result.error.message : "Could not confirm the change. Refresh your bookings before trying again.");
      } else {
        setMessage(success);
        form.reset();
      }
      refresh(() => router.refresh());
    } catch {
      setMessage("Could not reach the booking service. Refresh to check the latest status.");
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return <div className="live-bookings">
    <div className="live-booking-tools"><p>All times are in Philippine time. Each slot lasts 30 minutes.</p>
      <button type="button" className="text-button" disabled={busy} onClick={() => refresh(() => router.refresh())}>Refresh bookings</button>
    </div>
    <p className="live-booking-message" role="status">{message}</p>
    {canTeach && <section className="panel content-panel">
      <h2>Faculty availability</h2>
      <form name="publish" onSubmit={submit}>
        <label className="field-label" htmlFor="slot-start">Start time</label>
        <input id="slot-start" className="form-input" name="startsAt" type="datetime-local" min={todayInManila() + "T00:00"} step={1800} required />
        <button className="button button-primary" disabled={busy}>Publish slot</button>
      </form>
      <h3>Your open slots</h3>
      {ownSlots.length ? <ul>{ownSlots.map(slot => <li key={slot.id}>{slotTime(slot.starts_at)}</li>)}</ul> : <p>No open slots.</p>}
    </section>}
    {canStudy && <section id="availability" className="panel content-panel">
      <h2>Request a consultation</h2>
      {options.length ? <form name="request" onSubmit={submit}>
        <label className="field-label" htmlFor="faculty-slot">Faculty and available time</label>
        <select defaultValue="" id="faculty-slot" name="slot" className="form-input" required>
          <option value="" disabled>Choose a slot</option>
          {options.map(slot => <option key={slot.id} value={slot.id}>{slot.faculty_name} · {slotTime(slot.starts_at)}</option>)}
        </select>
        <label className="field-label" htmlFor="booking-topic">Topic</label>
        <input id="booking-topic" name="topic" className="form-input" required minLength={5} maxLength={120} />
        <label className="field-label" htmlFor="booking-concern">What would you like to discuss?</label>
        <textarea id="booking-concern" name="concern" className="form-input" rows={3} required minLength={20} maxLength={3000} />
        <button className="button button-primary" disabled={busy}>Send request</button>
      </form> : <p>No open faculty slots match your availability. Check back when faculty publish more times.</p>}
    </section>}
    <section className="panel content-panel"><h2>Consultation requests</h2>
      {data.requests.length === 0 && <p>Your requests and their decisions will appear here.</p>}
      {data.requests.map(booking => {
        const mineToReview = canTeach && booking.faculty_id === accountId;
        return <article key={booking.id} className="live-booking-row">
          <StatusBadge status={booking.status} /><h3>{booking.topic}</h3>
          <p>{mineToReview ? booking.student_name : booking.faculty_name} · {slotTime(booking.starts_at)}</p>
          <p className="live-concern">{booking.concern}</p>
          {mineToReview && booking.status === "Pending" && Date.parse(booking.starts_at) > Date.now() &&
            <form name="review" onSubmit={submit}>
              <input type="hidden" name="booking" value={booking.id} />
              <button name="decision" value="Approved" className="button button-primary" disabled={busy}>Approve</button>
              <button name="decision" value="Declined" className="button button-secondary" disabled={busy}>Decline</button>
            </form>}
        </article>;
      })}
    </section>
  </div>;
}

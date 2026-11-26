import type { BookingInput, Consultation, DemoState } from "@/types/domain";
import { faculty, timeSlots } from "@/lib/demo-data";
import { isWeekday, todayInManila } from "@/lib/dates";

export function validateDemoBooking(input: BookingInput, consultations: Consultation[]): string | null {
  const consultant = faculty.find((person) => person.id === input.facultyId);
  if (!consultant) return "Choose a faculty member.";
  if (consultant.availability === "unavailable") return "This faculty member is temporarily not accepting requests.";
  if (input.title.trim().length < 5) return "Add a short title with at least 5 characters.";
  if (input.title.length > 120) return "Keep the title under 120 characters.";
  if (input.concern.trim().length < 20) return "Describe your concern in at least 20 characters so your faculty member can prepare.";
  if (input.concern.length > 3000) return "Keep the concern under 3,000 characters.";
  if (input.mode !== "Face-to-face" && input.mode !== "Online") return "Choose a supported session mode.";
  if (consultant.availability === "waitlist") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !Number.isFinite(Date.parse(`${input.date}T00:00:00+08:00`))) return "Choose a valid date.";
  if (new Date(`${input.date}T12:00:00+08:00`).toISOString().slice(0, 10) !== input.date) return "Choose a valid calendar date.";
  if (input.date <= todayInManila()) return "Choose a date from tomorrow onward.";
  if (!isWeekday(input.date)) return "Sample consultation hours are Monday to Friday.";
  if (!timeSlots.includes(input.time)) return "Choose one of the available time slots.";
  const conflict = consultations.some((session) =>
    session.date === input.date && session.time === input.time && ["Pending", "Approved"].includes(session.status),
  );
  if (conflict) return "You already have a consultation at this time. Choose another slot.";
  return null;
}

export function availableDemoSlots(date: string, consultations: Consultation[]) {
  if (!date || !isWeekday(date) || date <= todayInManila()) return [];
  return timeSlots.filter((time) => !consultations.some((session) =>
    session.date === date && session.time === time && ["Approved", "Pending"].includes(session.status),
  ));
}

// Local demonstration only. Production booking must be an authorized DB transaction.
export function makeDemoConsultation(input: BookingInput): Consultation {
  const waitlisted = faculty.find((person) => person.id === input.facultyId)?.availability === "waitlist";
  return {
    id: `PN-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    facultyId: input.facultyId,
    title: input.title.trim(),
    concern: input.concern.trim(),
    mode: input.mode,
    date: waitlisted ? null : input.date,
    time: waitlisted ? null : input.time,
    status: waitlisted ? "Waitlisted" : "Pending",
    createdAt: new Date().toISOString(),
    messages: [],
  };
}

export function isDemoState(value: unknown): value is DemoState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<DemoState>;
  if (state.version !== 1 || !state.profile || typeof state.profile.name !== "string" || typeof state.profile.program !== "string" || typeof state.profile.year !== "string") return false;
  if (!Array.isArray(state.consultations) || !Array.isArray(state.tasks)) return false;
  return state.consultations.every((item) =>
    item && typeof item.id === "string" && faculty.some((person) => person.id === item.facultyId)
    && typeof item.title === "string" && typeof item.concern === "string"
    && (item.date === null || (typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && Number.isFinite(Date.parse(item.date))))
    && (item.time === null || timeSlots.includes(item.time))
    && ["Approved", "Pending", "Waitlisted", "Completed", "Cancelled", "Declined"].includes(item.status)
    && ["Face-to-face", "Online"].includes(item.mode)
    && typeof item.createdAt === "string" && (item.feedback === undefined || typeof item.feedback === "string")
    && Array.isArray(item.messages) && item.messages.every((message) => message && typeof message.id === "string" && typeof message.body === "string" && typeof message.createdAt === "string" && ["student", "faculty"].includes(message.author)),
  ) && state.tasks.every((item) => item && typeof item.id === "string" && typeof item.consultationId === "string" && typeof item.title === "string" && typeof item.detail === "string" && typeof item.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate) && Number.isFinite(Date.parse(item.dueDate)) && typeof item.completed === "boolean");
}

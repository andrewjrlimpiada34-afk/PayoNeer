export const TIME_ZONE = "Asia/Manila";

export function todayInManila() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDays(date: string, days: number) {
  const result = new Date(`${date}T12:00:00+08:00`);
  result.setUTCDate(result.getUTCDate() + days);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(result);
}

export function isWeekday(date: string) {
  const day = new Date(`${date}T12:00:00+08:00`).getUTCDay();
  return day > 0 && day < 6;
}

export function nextWeekday(date: string, offset = 1) {
  let result = addDays(date, offset);
  while (!isWeekday(result)) result = addDays(result, 1);
  return result;
}

export function formatDate(date: string | null, options?: Intl.DateTimeFormatOptions) {
  if (!date) return "Schedule to follow";
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    ...options,
    timeZone: TIME_ZONE,
  }).format(new Date(`${date}T12:00:00+08:00`));
}

export function formatTime(time: string | null) {
  if (!time) return "Awaiting a slot";
  const [hours, minutes] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
}

export function sessionEnd(time: string | null) {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  const total = hours * 60 + minutes + 30;
  return formatTime(`${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`);
}

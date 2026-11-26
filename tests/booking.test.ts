import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, nextWeekday, todayInManila } from "@/lib/dates";
import { createDemoState } from "@/lib/demo-data";
import { availableDemoSlots, isDemoState, validateDemoBooking } from "@/services/demo-booking";
import type { BookingInput } from "@/types/domain";
import { accountDemoStorage } from "@/services/demo-storage";

const valid: BookingInput = {
  facultyId: "sofia-reyes",
  date: "2026-10-21",
  time: "09:00",
  title: "Research methodology review",
  concern: "I would like to discuss how to measure the accuracy of our sensor prototype.",
  mode: "Face-to-face",
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-20T04:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("Philippine scheduling dates", () => {
  it("changes day at Manila midnight rather than UTC midnight", () => {
    vi.setSystemTime(new Date("2026-10-20T15:59:59Z"));
    expect(todayInManila()).toBe("2026-10-20");
    vi.setSystemTime(new Date("2026-10-20T16:00:00Z"));
    expect(todayInManila()).toBe("2026-10-21");
  });
  it("skips the weekend and handles month rollover", () => {
    expect(nextWeekday("2026-10-23")).toBe("2026-10-26");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("local demonstration booking rules", () => {
  it("accepts an open future weekday slot", () => {
    expect(validateDemoBooking(valid, [])).toBeNull();
  });
  it("rejects a participant conflict across different faculty", () => {
    const { consultations } = createDemoState("2026-10-20");
    expect(validateDemoBooking({ ...valid, facultyId: "miguel-santos", time: "10:00" }, consultations)).toContain("already have");
    expect(availableDemoSlots(valid.date, consultations)).not.toContain("10:00");
    expect(availableDemoSlots(valid.date, consultations)).toContain("10:30");
  });
  it("allows cancelled appointments to release a slot", () => {
    const { consultations } = createDemoState("2026-10-20");
    consultations[0].status = "Cancelled";
    expect(validateDemoBooking({ ...valid, time: "10:00" }, consultations)).toBeNull();
  });
  it("refuses unavailable faculty", () => {
    expect(validateDemoBooking({ ...valid, facultyId: "rafael-mendoza" }, [])).toContain("not accepting");
  });
  it("accepts a waitlist request without reserving a date/time", () => {
    expect(validateDemoBooking({ ...valid, facultyId: "elena-cruz", date: "", time: "" }, [])).toBeNull();
  });
  it("rejects same-day, weekend and impossible calendar dates", () => {
    expect(validateDemoBooking({ ...valid, date: "2026-10-20" }, [])).toContain("tomorrow");
    expect(validateDemoBooking({ ...valid, date: "2026-10-24" }, [])).toContain("Monday to Friday");
    expect(validateDemoBooking({ ...valid, date: "2026-11-31" }, [])).toContain("valid calendar date");
  });
  it("rejects a time outside the offered slots", () => {
    expect(validateDemoBooking({ ...valid, time: "02:00" }, [])).toContain("available time slots");
  });
  it("requires enough context for the faculty member", () => {
    expect(validateDemoBooking({ ...valid, concern: "Help" }, [])).toContain("20 characters");
  });
});

describe("saved demo data", () => {
  it("isolates two accounts on one browser and leaves unowned legacy records untouched", () => {
    const records = new Map([["payoneer.demo.v1", "legacy"]]);
    const storage = {
      getItem: (key: string) => records.get(key) ?? null,
      setItem: (key: string, value: string) => { records.set(key, value); },
    };
    const alice = accountDemoStorage(storage, "alice");
    const bob = accountDemoStorage(storage, "bob");
    expect(alice.read()).toBeNull();
    const first = createDemoState("2026-11-01");
    alice.save(first);
    expect(bob.read()).toBeNull();
    bob.save(createDemoState("2026-11-20"));
    expect(JSON.parse(alice.read()!)).toEqual(first);
    expect(records.get("payoneer.demo.v1")).toBe("legacy");
  });
  it("accepts the seed and rejects malformed or unknown records", () => {
    const state = createDemoState("2026-10-20");
    expect(isDemoState(state)).toBe(true);
    expect(isDemoState({ ...state, version: 2 })).toBe(false);
    expect(isDemoState({ ...state, tasks: [{ id: "broken" }] })).toBe(false);
    expect(isDemoState({ ...state, consultations: [{ ...state.consultations[0], facultyId: "missing" }] })).toBe(false);
  });
});

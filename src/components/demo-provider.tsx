"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { BookingInput, DemoState } from "@/types/domain";
import { createDemoState } from "@/lib/demo-data";
import { isDemoState, makeDemoConsultation, validateDemoBooking } from "@/services/demo-booking";
import { accountDemoStorage, clearLegacyDemoRecords } from "@/services/demo-storage";

type DemoContextValue = {
  state: DemoState;
  ready: boolean;
  storageWarning: string;
  book: (input: BookingInput) => { id: string } | { error: string };
  cancel: (id: string) => void;
  toggleTask: (id: string) => void;
  addMessage: (id: string, body: string) => void;
  updateProfile: (profile: DemoState["profile"]) => void;
  reset: () => void;
};
const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ accountId, displayName, children }: { accountId: string; displayName: string; children: ReactNode }) {
  const [state, setState] = useState<DemoState>(() => createDemoState(displayName));
  const current = useRef(state);
  const [ready, setReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState("");

  useEffect(() => {
    let initial = createDemoState(displayName);
    try {
      clearLegacyDemoRecords(localStorage);
      const stored = accountDemoStorage(localStorage, accountId).read();
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (isDemoState(parsed)) initial = parsed;
        else setStorageWarning("Your saved demo was incompatible, so a fresh sample workspace was loaded.");
      }
    } catch {
      setStorageWarning("Browser storage is unavailable. Changes will last for this visit only.");
    }
    current.current = initial;
    setState(initial);
    setReady(true);
  }, [accountId, displayName]);

  function update(next: DemoState) {
    current.current = next;
    setState(next);
    try {
      accountDemoStorage(localStorage, accountId).save(next);
    } catch {
      setStorageWarning("Your browser could not save these changes. They will last for this visit only.");
    }
  }

  const value: DemoContextValue = {
    state, ready, storageWarning,
    book(input) {
      const latest = current.current;
      const error = validateDemoBooking(input, latest.consultations);
      if (error) return { error };
      const consultation = makeDemoConsultation(input);
      update({ ...latest, consultations: [consultation, ...latest.consultations] });
      return { id: consultation.id };
    },
    cancel(id) {
      const latest = current.current;
      update({ ...latest, consultations: latest.consultations.map((item) => item.id === id && ["Pending", "Approved", "Waitlisted"].includes(item.status) ? { ...item, status: "Cancelled" } : item) });
    },
    toggleTask(id) {
      const latest = current.current;
      update({ ...latest, tasks: latest.tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task) });
    },
    addMessage(id, body) {
      const latest = current.current;
      if (!body.trim() || body.length > 2000) return;
      update({ ...latest, consultations: latest.consultations.map((item) => item.id === id && ["Pending", "Approved"].includes(item.status)
        ? { ...item, messages: [...item.messages, { id: crypto.randomUUID(), body: body.trim(), author: "student", createdAt: new Date().toISOString() }] } : item) });
    },
    updateProfile(profile) { update({ ...current.current, profile }); },
    reset() { update(createDemoState(displayName)); },
  };

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error("useDemo must be used inside DemoProvider");
  return context;
}

import type { DemoState, Faculty } from "@/types/domain";
import { addDays, nextWeekday } from "./dates";

// All people, appointments and academic work in this file are fictional samples.
export const faculty: Faculty[] = [
  {
    id: "sofia-reyes", name: "Engr. Sofia Reyes", initials: "SR",
    role: "Associate Professor", program: "Computer Engineering",
    expertise: ["Embedded systems", "IoT", "Thesis advising"],
    availability: "available", color: "sage", office: "Engineering Building, Room 203",
    bio: "Helping students turn ideas into thoughtful, practical engineering solutions. Consult on embedded systems, connected devices, and research methodology.",
  },
  {
    id: "miguel-santos", name: "Engr. Miguel Santos", initials: "MS",
    role: "Assistant Professor", program: "Electrical Engineering",
    expertise: ["Power systems", "Circuit analysis", "Renewable energy"],
    availability: "available", color: "sand", office: "Engineering Building, Room 105",
    bio: "Explore circuit design, power systems, and sustainable energy. Bring your calculations, diagrams, and a short description of the problem you are working on.",
  },
  {
    id: "elena-cruz", name: "Engr. Elena Cruz", initials: "EC",
    role: "Research Adviser", program: "Civil Engineering",
    expertise: ["Structural design", "Research methods", "Project planning"],
    availability: "waitlist", color: "rose", office: "Engineering Building, Room 201",
    bio: "Guidance on structural analysis, project planning, and the research process. Currently accepting waitlist requests for the next available consultation.",
  },
  {
    id: "rafael-mendoza", name: "Engr. Rafael Mendoza", initials: "RM",
    role: "Assistant Professor", program: "Mechanical Engineering",
    expertise: ["Machine design", "Thermodynamics", "CAD"],
    availability: "unavailable", color: "blue", office: "Engineering Building, Room 108",
    bio: "Practical support for machine design, CAD modeling, and thermal systems. New consultation requests are temporarily paused.",
  },
];

export const timeSlots = ["09:00", "09:30", "10:00", "10:30", "13:00", "13:30", "14:00", "14:30"];

export function createDemoState(today: string): DemoState {
  const tomorrow = nextWeekday(today);
  const later = nextWeekday(tomorrow);
  const previous = addDays(today, -4);
  return {
    version: 1,
    profile: { name: "Alex Dela Cruz", program: "Computer Engineering", year: "3rd year" },
    consultations: [
      {
        id: "PN-1001", facultyId: "sofia-reyes", title: "Thesis proposal consultation",
        concern: "I would like guidance on narrowing the scope of our IoT-based environmental monitoring project and reviewing our initial methodology.",
        date: tomorrow, time: "10:00", mode: "Face-to-face", status: "Approved", createdAt: `${today}T08:00:00+08:00`,
        messages: [{ id: "m1", author: "faculty", body: "Happy to help. Please bring your proposal outline and a simple diagram of your proposed system.", createdAt: `${today}T09:00:00+08:00` }],
      },
      {
        id: "PN-1002", facultyId: "miguel-santos", title: "Circuit design review",
        concern: "Could we review the power supply circuit for our sensor prototype? I have prepared a schematic and component list.",
        date: later, time: "13:00", mode: "Face-to-face", status: "Pending", createdAt: `${today}T10:00:00+08:00`, messages: [],
      },
      {
        id: "PN-1003", facultyId: "sofia-reyes", title: "Research direction & next steps",
        concern: "An initial discussion of possible research topics and project feasibility.",
        date: previous, time: "09:00", mode: "Face-to-face", status: "Completed", createdAt: `${previous}T08:00:00+08:00`, messages: [],
        feedback: "Focus on a clear, measurable problem. Review related studies, compare existing solutions, and prepare a system block diagram before the next consultation.",
      },
    ],
    tasks: [
      { id: "t1", consultationId: "PN-1003", title: "Refine your research objectives", detail: "Make each objective specific and measurable.", dueDate: tomorrow, completed: false },
      { id: "t2", consultationId: "PN-1003", title: "Prepare a system block diagram", detail: "Include the sensors, controller, and data flow.", dueDate: later, completed: false },
      { id: "t3", consultationId: "PN-1003", title: "Review three related studies", detail: "Summarize the problem, method, and findings.", dueDate: addDays(today, -1), completed: true },
    ],
  };
}

import type { DemoState, Faculty } from "@/types/domain";

// Faculty directory examples for the practice workspace.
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

export function createDemoState(displayName: string): DemoState {
  return {
    version: 1,
    profile: { name: displayName, program: "", year: "" },
    consultations: [],
    tasks: [],
  };
}

export type Availability = "available" | "waitlist" | "unavailable";
export type ConsultationStatus =
  | "Approved"
  | "Pending"
  | "Waitlisted"
  | "Completed"
  | "Cancelled"
  | "Declined";

export type Faculty = {
  id: string;
  name: string;
  initials: string;
  role: string;
  program: string;
  expertise: string[];
  availability: Availability;
  color: string;
  office: string;
  bio: string;
  avatarUrl?: string;
};

export type Consultation = {
  id: string;
  facultyId: string;
  title: string;
  concern: string;
  date: string | null;
  time: string | null;
  mode: "Face-to-face" | "Online";
  status: ConsultationStatus;
  createdAt: string;
  messages: { id: string; author: "student" | "faculty"; body: string; createdAt: string }[];
  feedback?: string;
};

export type Task = {
  id: string;
  consultationId: string;
  title: string;
  detail: string;
  dueDate: string;
  completed: boolean;
};

export type DemoState = {
  version: 1;
  profile: { name: string; program: string; year: string };
  consultations: Consultation[];
  tasks: Task[];
};

export type BookingInput = {
  facultyId: string;
  title: string;
  concern: string;
  date: string;
  time: string;
  mode: Consultation["mode"];
};

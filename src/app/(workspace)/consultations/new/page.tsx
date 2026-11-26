import { NewConsultation } from "@/features/consultations/consultation-screens";
import { redirect } from "next/navigation";

export default async function NewConsultationPage({ searchParams }: { searchParams: Promise<{ faculty?: string; view?: string }> }) {
  const { faculty, view } = await searchParams;
  if (!faculty && view !== "sample") redirect("/consultations");
  return <NewConsultation key={faculty ?? ""} initialFaculty={faculty} />;
}

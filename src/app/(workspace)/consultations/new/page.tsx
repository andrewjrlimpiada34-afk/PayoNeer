import { NewConsultation } from "@/features/consultations/consultation-screens";
export default async function NewConsultationPage({ searchParams }: { searchParams: Promise<{ faculty?: string }> }) {
  const { faculty } = await searchParams;
  return <NewConsultation key={faculty ?? ""} initialFaculty={faculty} />;
}

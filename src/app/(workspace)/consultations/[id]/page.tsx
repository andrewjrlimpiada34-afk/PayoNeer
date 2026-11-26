import { ConsultationDetail } from "@/features/consultations/consultation-screens";
export default async function ConsultationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConsultationDetail id={id} />;
}

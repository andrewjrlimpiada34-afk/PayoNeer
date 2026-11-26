import { FacultyProfile } from "@/features/faculty/faculty-screens";
import { notFound } from "next/navigation";
import { faculty } from "@/lib/demo-data";
export default async function FacultyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!faculty.some((person) => person.id === id)) notFound();
  return <FacultyProfile id={id} />;
}

import { FacultyDirectory } from "@/features/faculty/faculty-screens";
export default async function FacultyPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <FacultyDirectory key={q ?? ""} initialQuery={q} />;
}

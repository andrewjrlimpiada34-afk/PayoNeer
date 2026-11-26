import Link from "next/link";
import { PageHeading } from "@/components/ui";
import { LiveBookings, type BookingWorkspace } from "@/features/consultations/live-bookings";
import { requireWorkspaceAccount } from "@/lib/server/workspace-access";
import { createClient } from "@/lib/supabase/server";

export default async function ConsultationsPage() {
  const account = await requireWorkspaceAccount();
  const canTeach = account.roles.some(role => ["faculty", "professor", "adviser"].includes(role));
  const canStudy = account.roles.some(role => ["student", "researcher"].includes(role));
  const heading = <PageHeading eyebrow="APPOINTMENTS" title="Consultations" description="Manage your faculty consultation schedule."
    action={<Link href="/consultations/samples" className="button button-secondary">View sample consultations</Link>} />;
  if (!canStudy && !canTeach) return <>{heading}<p className="notice">Booking requires a student, researcher or faculty role.</p></>;
  const client = await createClient();
  const { data, error } = await client.rpc("payoneer_booking_workspace");
  if (error || !data) return <>{heading}<p className="notice" role="alert">{error?.code === "PGRST202"
    ? "Live booking setup is pending. Ask your administrator to apply the consultation booking migration."
    : "Your bookings could not be loaded. Refresh to try again."}</p></>;
  return <>{heading}<LiveBookings data={data as BookingWorkspace} accountId={account.id} canStudy={canStudy} canTeach={canTeach} /></>;
}

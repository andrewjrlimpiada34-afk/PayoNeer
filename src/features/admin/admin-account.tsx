"use client";

import { ShieldCheck } from "lucide-react";
import { PageHeading } from "@/components/ui";
import { ProfileImageEditor } from "@/components/profile-image-editor";
import { useAdminWorkspace } from "./admin-shell";

export function AdminAccount() {
  const { account, local } = useAdminWorkspace();
  return <><PageHeading eyebrow="YOUR ADMINISTRATOR ACCOUNT" title="Your own workspace." description="Manage your profile photo and review your administrator access." /><ProfileImageEditor name={account?.displayName ?? "Local administrator"} /><section className="panel admin-account-details"><div className="admin-section-heading"><h2><ShieldCheck size={19} />Account details</h2><span>{local ? "Local preview" : "Verified account"}</span></div><dl><div><dt>Display name</dt><dd>{account?.displayName ?? "Local administrator"}</dd></div><div><dt>Assigned roles</dt><dd>{account?.roles.join(", ") ?? "Local preview only"}</dd></div><div><dt>Account ID</dt><dd>{account?.id ?? "No connected account"}</dd></div><div><dt>Workspace</dt><dd>{local ? "Browser-local preview" : "Supabase account"}</dd></div></dl><p>Role assignments and account provisioning are managed by your trusted system administrator.</p></section></>;
}

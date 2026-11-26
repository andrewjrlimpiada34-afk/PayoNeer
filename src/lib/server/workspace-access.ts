import "server-only";
import { redirect } from "next/navigation";
import { ApiError, currentAccount } from "./account";

export async function requireWorkspaceAccount() {
  let account;
  try { account = await currentAccount(); }
  catch (error) {
    if (!(error instanceof ApiError)) throw error;
    redirect(`/sign-in?status=${error.status === 403 ? "disabled" : "setup"}`);
  }
  if (!account) redirect("/sign-in");
  if (!account.roles.length) redirect("/sign-in?status=pending");
  return account;
}

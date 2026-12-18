import { BrandMasthead } from "@/components/brand-logo";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import RosterActionForm from "@/components/roster-action-form";
import { createClient } from "@/lib/supabase/server";
import { canAcceptInvitation, formatInvitationDate, invitationLoginPath, isInvitationToken, type InvitationSummary } from "@/lib/team-invitations";
import { acceptInvitation, switchInvitationAccount } from "./actions";

export const metadata: Metadata = { referrer: "no-referrer" };

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let summary: InvitationSummary | null = null;
  let failed = false;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect(isInvitationToken(token) ? invitationLoginPath(token) : "/login");
  if (isInvitationToken(token)) {
    try {
      const { data, error } = await supabase.rpc("get_team_invitation_summary", { invitation_token: token });
      if (error) failed = true;
      else summary = data?.[0] ?? null;
    } catch { failed = true; }
  }
  return <main className="min-h-screen bg-background px-6 py-10 text-foreground"><div className="mx-auto max-w-2xl"><BrandMasthead />
    <Link href="/" className="text-sm text-emphasis">← Back to dashboard</Link>
    <h1 className="my-8 text-4xl font-bold">Team Invitation</h1>
    <section className="space-y-5 rounded-2xl border border-line bg-surface p-6">
      {!summary ? <p role="alert" className="text-danger">{failed ? "Unable to load this invitation. Reload and try again." : "This invitation is invalid or unavailable."}</p> : <>
        <h2 className="text-2xl font-semibold">{summary.team_name}</h2>
        <p className="capitalize text-emphasis">{summary.invitation_role.replace("_", " ")} · {canAcceptInvitation(summary) ? "pending" : summary.invitation_status === "pending" ? "expired" : summary.invitation_status}</p>
        <p className="text-muted">Expires {formatInvitationDate(summary.expires_at)}</p>
        <p className="text-sm text-muted">Accept using the account associated with this invitation. Existing memberships on other teams will stay the same.</p>
        {summary.invitation_role === "athlete" && <p className="rounded-xl border border-warning bg-warning-surface p-4 text-sm text-warning">This legacy athlete invitation adds team membership only. It does not create a training profile; ask the coach for a family invitation to set up training.</p>}
        {canAcceptInvitation(summary) ? <RosterActionForm action={acceptInvitation.bind(null, token)} label="Accept Invitation" /> : <p className="text-muted">This invitation cannot be accepted. If you already accepted it, open your dashboard. Otherwise, ask the coach for a new link.</p>}
      </>}
      {isInvitationToken(token) && <RosterActionForm action={switchInvitationAccount.bind(null, token)} label="Sign in with another account" />}
    </section>
  </div></main>;
}

"use client";

import { useActionState, useState, type ReactNode } from "react";
import { formatInvitationDate, type RosterState } from "@/lib/team-invitations";

const idle: RosterState = { status: "idle", message: "" };
export default function RosterActionForm({ action, label, children, confirmation, resetHref }: {
  action: (state: RosterState, data: FormData) => Promise<RosterState>;
  label: string; children?: ReactNode; confirmation?: string; resetHref?: string;
}) {
  const [state, formAction, pending] = useActionState(action, idle);
  const [copyMessage, setCopyMessage] = useState("");
  const disabled = pending || state.status === "review_required" || state.status === "success";
  const failed = state.status === "error" || state.status === "review_required";
  const link = state.invitationPath ? (typeof window === "undefined" ? state.invitationPath : new URL(state.invitationPath, window.location.origin).href) : "";
  return <form action={formAction} className="space-y-4" onSubmit={(event) => {
    if (confirmation && !window.confirm(confirmation)) event.preventDefault();
  }}>
    {state.message && <p role={failed ? "alert" : "status"} className={failed ? "text-danger" : "text-emphasis"}>{state.message}</p>}
    {link && <div className="space-y-3">
      <p className="text-secondary">{state.email} · {state.role?.replace("_", " ")}</p>
      {state.expiresAt && <p className="text-sm text-muted">Expires {formatInvitationDate(state.expiresAt)}</p>}
      <label className="block text-sm text-muted">Invitation URL<input readOnly value={link} onFocus={(event) => event.target.select()} className="mt-2 w-full rounded-lg border border-control bg-background p-3 text-foreground" /></label>
      <button type="button" className="rounded-lg border border-strong px-4 py-2 text-emphasis" onClick={async () => {
        try { await navigator.clipboard.writeText(link); setCopyMessage("Invitation link copied."); }
        catch { setCopyMessage("Copy is unavailable. Select the invitation URL and copy it manually."); }
      }}>Copy Invitation Link</button>
      {copyMessage && <p role="status" className="text-sm text-muted">{copyMessage}</p>}
      <p className="text-sm leading-6 text-muted">Send this link privately to the intended recipient. They must sign in or create an account with the invited email. If it expires or reaches the wrong account, revoke or replace it before sharing a new link.</p>
      {resetHref && <a href={resetHref} className="block text-emphasis">Invite another person →</a>}
    </div>}
    {!link && <fieldset disabled={disabled} className="space-y-4">
      {children}
      <button type="submit" disabled={disabled} className="rounded-xl bg-action px-4 py-2 font-semibold text-on-action disabled:cursor-not-allowed disabled:opacity-50">{pending ? "Saving…" : label}</button>
    </fieldset>}
  </form>;
}

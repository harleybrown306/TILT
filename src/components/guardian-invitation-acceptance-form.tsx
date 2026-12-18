"use client";

import { useActionState } from "react";
import type { GuardianInvitationAcceptanceState } from "@/app/guardian-invite/[token]/actions";

const idle: GuardianInvitationAcceptanceState = { status: "idle", message: "" };

export default function GuardianInvitationAcceptanceForm({ action }: {
  action: (state: GuardianInvitationAcceptanceState, data: FormData) => Promise<GuardianInvitationAcceptanceState>;
}) {
  const [state, formAction, pending] = useActionState(action, idle);
  const failed = state.status === "error" || state.status === "review_required";
  return <form action={formAction} className="mt-6 space-y-4">
    {state.message && <p role={failed ? "alert" : "status"} className={failed ? "text-danger" : "text-emphasis"}>{state.message}</p>}
    <button type="submit" disabled={pending || state.status === "review_required"} className="rounded-xl bg-action px-4 py-2 font-semibold text-on-action disabled:cursor-not-allowed disabled:opacity-50">{pending ? "Accepting…" : "Accept guardian access"}</button>
  </form>;
}

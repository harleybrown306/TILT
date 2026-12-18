"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  resolveRecipientIds,
  type AssignmentAthlete,
  type AssignmentGroup,
  type AssignmentPlan,
  type AssignmentState,
} from "@/lib/training-assignment";
import { assignTraining } from "./actions";

const initialState: AssignmentState = { status: "idle", message: "" };

function toggleId(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];
}

export default function AssignmentForm({ teamId, plans, groups, athletes, defaultStartDate }: {
  teamId: string;
  plans: AssignmentPlan[];
  groups: AssignmentGroup[];
  athletes: AssignmentAthlete[];
  defaultStartDate: string;
}) {
  const [individualIds, setIndividualIds] = useState<string[]>([]);
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [planId, setPlanId] = useState("");
  // One mounted form owns one retry-safe idempotency key. Error responses retain
  // this hidden value for a safe manual retry; the fresh assignment page mounts
  // a new form and therefore creates a new request.
  const [assignmentRequestId] = useState(() => crypto.randomUUID());
  const [state, formAction, pending] = useActionState(assignTraining.bind(null, teamId), initialState);
  const recipientIds = resolveRecipientIds(
    individualIds,
    groups.filter((group) => groupIds.includes(group.id)).flatMap((group) => group.athleteIds),
    athletes.map((athlete) => athlete.athleteId),
  );
  const recipients = athletes.filter((athlete) => recipientIds.includes(athlete.athleteId));
  const selectedPlan = plans.find((plan) => plan.id === planId);
  const inputClass = "w-full rounded-xl border border-control bg-background px-4 py-3 text-foreground outline-none focus:border-strong";

  if (state.status === "success") {
    return <section role="status" className="rounded-2xl border border-strong bg-surface p-8">
      <h2 className="text-2xl font-semibold text-emphasis">Training assigned</h2>
      <p className="mt-3 text-secondary">{state.message}</p>
      <div className="mt-6 flex flex-wrap gap-4">
        <Link href={`/teams/${teamId}`} className="rounded-xl bg-action px-5 py-3 font-semibold text-on-action">Back to team dashboard</Link>
        {/* A fresh page creates a new assignment action rather than resubmitting this one. */}
        <a href={`/teams/${teamId}/assign`} className="rounded-xl border border-control px-5 py-3 font-semibold">Assign another plan</a>
      </div>
    </section>;
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="assignmentRequestId" value={assignmentRequestId} />
      {state.message && <div role="alert" className="rounded-2xl border border-danger bg-danger-surface p-5 text-danger">{state.message}</div>}
      <fieldset disabled={pending || state.status === "review_required"} className="space-y-6 disabled:opacity-70">
        <section className="space-y-5 rounded-2xl border border-line bg-surface p-6">
          <div>
            <label htmlFor="training-plan" className="mb-2 block font-medium">Training plan</label>
            {plans.length === 0 ? <div className="rounded-xl border border-control bg-background p-4">
              <p className="text-secondary">No active training plans are available in your coach library.</p>
              <p className="mt-2 text-sm leading-6 text-muted">Copy a TILT template or create a plan, then activate it before assigning. This beta does not include workout authoring, so a usable workout or published template must already be available.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href={`/teams/${teamId}/plans?view=templates`} className="rounded-lg bg-action px-4 py-2 text-sm font-semibold text-on-action hover:bg-action-hover">Use a TILT template</Link>
                <Link href={`/teams/${teamId}/plans/new`} className="rounded-lg border border-control px-4 py-2 text-sm font-semibold text-secondary hover:bg-subtle">Create a plan</Link>
              </div>
            </div> : <>
              <select id="training-plan" name="trainingPlanId" required value={planId} onChange={(event) => setPlanId(event.target.value)} className={inputClass}>
                <option value="">Select a training plan</option>
                {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
              </select>
              {selectedPlan?.description && <p className="mt-2 text-sm text-muted">{selectedPlan.description}</p>}
            </>}
          </div>
          <div>
            <label htmlFor="start-date" className="mb-2 block font-medium">Start date</label>
            <input id="start-date" name="startDate" type="date" required defaultValue={defaultStartDate} className={inputClass} />
            <p className="mt-2 text-sm text-muted">Training dates use America/Chicago.</p>
          </div>
          <div>
            <label htmlFor="assignment-notes" className="mb-2 block font-medium">Notes <span className="font-normal text-muted">(optional)</span></label>
            <textarea id="assignment-notes" name="notes" rows={3} className={inputClass} />
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-6" aria-labelledby="groups-heading">
          <h2 id="groups-heading" className="text-2xl font-semibold">Groups</h2>
          <p className="mt-2 text-sm text-muted">Select any groups you want to include. Groups are optional.</p>
          {groups.length === 0 ? <p className="mt-5 text-muted">No groups have been created. You can still select individual athletes below.</p> : <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {groups.map((group) => <label key={group.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-control p-4">
              <input type="checkbox" name="groupIds" value={group.id} checked={groupIds.includes(group.id)} onChange={() => setGroupIds(toggleId(groupIds, group.id))} className="mt-1 accent-emphasis" />
              <span><span className="block font-semibold">{group.name}</span><span className="mt-1 block text-sm text-muted">{group.athleteIds.length} {group.athleteIds.length === 1 ? "athlete" : "athletes"}</span></span>
            </label>)}
          </div>}
        </section>

        <section className="rounded-2xl border border-line bg-surface p-6" aria-labelledby="athletes-heading">
          <h2 id="athletes-heading" className="text-2xl font-semibold">Athletes</h2>
          {athletes.length === 0 ? <p className="mt-5 text-muted">No athletes are on this team. Add athletes to the roster before assigning training.</p> : <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {athletes.map((athlete) => {
              const includedThroughGroup = groups.some((group) => groupIds.includes(group.id) && group.athleteIds.includes(athlete.athleteId));
              return <label key={athlete.athleteId} className="flex cursor-pointer items-start gap-3 rounded-xl border border-control p-4">
                <input type="checkbox" name="athleteIds" value={athlete.athleteId} checked={individualIds.includes(athlete.athleteId)} onChange={() => setIndividualIds(toggleId(individualIds, athlete.athleteId))} className="mt-1 accent-emphasis" />
                <span><span className="block font-semibold">{athlete.name}</span>{includedThroughGroup && <span className="mt-1 block text-sm text-emphasis">Included through a selected group</span>}</span>
              </label>;
            })}
          </div>}
        </section>

        <section className="rounded-2xl border border-strong bg-surface p-6" aria-labelledby="recipient-heading">
          <h2 id="recipient-heading" className="text-2xl font-semibold" aria-live="polite">{recipients.length} unique {recipients.length === 1 ? "athlete" : "athletes"} will receive training</h2>
          <p className="mt-2 text-sm text-muted">Each athlete receives one assignment, even when selected individually and through multiple groups. Group membership is checked again when you submit.</p>
          {recipients.length > 0 ? <ul className="mt-4 flex flex-wrap gap-2" aria-label="Selected recipients">
            {recipients.map((athlete) => <li key={athlete.athleteId} className="rounded-full bg-subtle px-3 py-1 text-sm">{athlete.name}</li>)}
          </ul> : <p className="mt-4 text-muted">Select athletes or a group containing athletes to continue.</p>}
          {!plans.length && <p role="status" className="mt-4 text-sm leading-6 text-warning">
            Assignment is unavailable until you activate a plan. Draft and archived plans cannot be assigned; TILT templates must be copied first.
          </p>}
          <button type="submit" disabled={!planId || !recipients.length || pending || state.status === "review_required"} className="mt-6 rounded-xl bg-action px-6 py-3 font-bold text-on-action transition hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-50">
            {pending ? "Assigning training…" : "Assign Training"}
          </button>
        </section>
      </fieldset>
    </form>
  );
}

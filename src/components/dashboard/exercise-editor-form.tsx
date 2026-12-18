"use client";
import { useActionState } from "react";
import Link from "next/link";
import type { ExerciseActionState, ExerciseFields } from "@/lib/exercise-editor";
export default function ExerciseEditorForm({ action, initial, version = "" }: { action: (state: ExerciseActionState, form: FormData) => Promise<ExerciseActionState>; initial?: ExerciseFields; version?: string }) {
  const [state, submit, pending] = useActionState(action, { status: "idle" });
  const locked = pending || state.status === "saved";
  return <form action={submit} className="mt-6 space-y-5"><input type="hidden" name="version" value={version} /><fieldset disabled={locked} className="grid gap-5 sm:grid-cols-2"><legend className="sr-only">Exercise details</legend>
    <label className="content-field sm:col-span-2">Name<input name="name" required maxLength={160} defaultValue={initial?.name} /></label>
    <label className="content-field">Category<input name="category" maxLength={100} defaultValue={initial?.category ?? ""} /></label>
    <label className="content-field">Difficulty<select name="difficulty" defaultValue={initial?.difficulty ?? "novice"}>{["novice", "intermediate", "advanced"].map(value => <option key={value}>{value}</option>)}</select></label>
    <label className="content-field sm:col-span-2">Instructions<textarea name="instructions" rows={4} maxLength={8000} defaultValue={initial?.instructions ?? ""} /></label>
    <label className="content-field sm:col-span-2">Coaching cues<textarea name="explanation" rows={3} maxLength={8000} defaultValue={initial?.explanation ?? ""} /></label>
    <label className="content-field sm:col-span-2">Skills developed (comma separated)<input name="skills" maxLength={1000} defaultValue={initial?.skills.join(", ")} /></label>
    <label className="content-field sm:col-span-2">Video reference (HTTPS)<input name="video_url" type="url" maxLength={2048} defaultValue={initial?.video_url ?? ""} /></label>
    <label className="content-field sm:col-span-2">Image references (one HTTPS URL per line, maximum eight)<textarea name="images" rows={3} maxLength={8000} defaultValue={initial?.images.join("\n")} /></label>
    <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="switch_need" defaultChecked={initial?.switch_need} />Exercise calls for switching hands</label>
    <label className="content-field">Visibility<select name="visibility" defaultValue={initial?.visibility ?? "private"}><option value="private">Private — your library</option><option value="team">Team — current members</option></select></label>
    <p className="text-sm text-muted sm:col-span-2">Switching is an instruction flag, not an equal hand allocation. Off-hand prescriptions are set per workout block; an unchecked flag does not establish strong-hand use. Source imports and global publication are unavailable here.</p>
    <button className="min-h-11 rounded-xl bg-action px-5 py-3 font-semibold text-on-action disabled:opacity-60" type="submit">{pending ? "Saving…" : "Save exercise"}</button>
  </fieldset>{state.message && <p role={state.status === "error" ? "alert" : "status"}>{state.message}</p>}{state.href && <Link className="inline-flex min-h-11 items-center font-semibold underline" href={state.href}>{state.status === "saved" ? "Open saved preview" : "Check save status before retrying"}</Link>}</form>;
}

"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

export type WorkoutEditorExercise = {
  id: string;
  name: string;
  category: string | null;
  skills: string[];
  difficulty: string;
};

export type WorkoutEditorSelection = {
  id: string;
  exerciseId: string | null;
  name: string;
  category: string | null;
  skills: string[];
  durationSeconds: number;
  restSeconds: number;
  // null means the prescription did not make a hand designation. In
  // particular, false means only “not marked off hand,” never “strong hand.”
  offHand: boolean | null;
};

export type WorkoutEditorInitial = {
  name: string;
  description: string;
  difficulty: "novice" | "intermediate" | "advanced";
  visibility: "private" | "team" | "public";
  selectedExercises: WorkoutEditorSelection[];
};

type Visibility = WorkoutEditorInitial["visibility"];

function splitSeconds(value: number) {
  const total = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  return { minutes: Math.floor(total / 60), seconds: total % 60 };
}

function secondsFromParts(minutes: string, seconds: string) {
  const wholeMinutes = Math.max(0, Math.floor(Number(minutes) || 0));
  const remainder = Math.min(59, Math.max(0, Math.floor(Number(seconds) || 0)));
  return wholeMinutes * 60 + remainder;
}

function emptySelection(exercise: WorkoutEditorExercise): WorkoutEditorSelection {
  const instanceId = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return {
    // A workout may intentionally contain the same exercise more than once,
    // so each addition needs its own local step identity.
    id: `new-${exercise.id}-${instanceId}`,
    exerciseId: exercise.id,
    name: exercise.name,
    category: exercise.category,
    skills: exercise.skills,
    durationSeconds: 60,
    restSeconds: 30,
    offHand: null,
  };
}

export default function WorkoutEditorForm({
  exercises,
  initial,
  canShareWithTeam,
  onClose,
}: {
  exercises: WorkoutEditorExercise[];
  initial?: WorkoutEditorInitial;
  canShareWithTeam: boolean;
  onClose: () => void;
}) {
  const editing = Boolean(initial);
  const titleId = useId();
  const searchInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [difficulty, setDifficulty] = useState<WorkoutEditorInitial["difficulty"]>(initial?.difficulty ?? "novice");
  const [visibility, setVisibility] = useState<Visibility>(initial?.visibility ?? "private");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<WorkoutEditorSelection[]>(initial?.selectedExercises ?? []);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectionError, setSelectionError] = useState("");
  const [submissionMessage, setSubmissionMessage] = useState("");

  useEffect(() => () => { if (imagePreview) URL.revokeObjectURL(imagePreview); }, [imagePreview]);

  const matchingExercises = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    // The picker is search-led: the library is not rendered as a second,
    // potentially confusing exercise list until the author starts searching.
    if (!query) return [];
    return exercises.filter((exercise) => [exercise.name, exercise.category ?? "", ...exercise.skills]
      .join(" ").toLocaleLowerCase().includes(query)).slice(0, 12);
  }, [exercises, search]);

  function addExercise(exercise: WorkoutEditorExercise) {
    setSelected((current) => [...current, emptySelection(exercise)]);
    setSelectionError("");
    setSearch("");
  }

  function updateSelection(id: string, patch: Partial<WorkoutEditorSelection>) {
    setSelected((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  }

  function updateSeconds(id: string, field: "durationSeconds" | "restSeconds", part: "minutes" | "seconds", value: string) {
    setSelected((current) => current.map((item) => {
      if (item.id !== id) return item;
      const parts = splitSeconds(item[field]);
      return { ...item, [field]: secondsFromParts(part === "minutes" ? value : String(parts.minutes), part === "seconds" ? value : String(parts.seconds)) };
    }));
  }

  function move(id: string, direction: -1 | 1) {
    setSelected((current) => {
      const from = current.findIndex((item) => item.id === id);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= current.length) return current;
      const next = [...current];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  }

  function selectImage(file: File | undefined) {
    if (!file) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(URL.createObjectURL(file));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selected.length === 0) {
      setSelectionError("Select at least one authorized exercise before continuing.");
      searchInput.current?.focus();
      return;
    }
    setSelectionError("");
    // This bounded beta surface intentionally stops before persistence. The
    // normalized seconds fields remain available to the future reviewed save
    // workflow, but it performs no client, server, or remote write today.
    setSubmissionMessage(`${editing ? "Changes reviewed" : "Workout draft reviewed"}. No database changes have been made; transactional workout saving is still gated for approval.`);
  }

  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/35 p-4 sm:p-8" role="presentation">
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="mx-auto my-4 w-full max-w-6xl rounded-2xl border border-line bg-background p-5 shadow-2xl sm:my-8 sm:p-8">
      <div className="flex items-start justify-between gap-6 border-b border-line pb-5"><div><p className="text-sm font-semibold uppercase tracking-widest text-emphasis">Workout editor</p><h2 id={titleId} className="mt-2 text-3xl font-bold">{editing ? "Edit workout" : "Create new workout"}</h2><p className="mt-2 text-sm text-muted">Local composition review only. This form does not save or upload content during the limited beta.</p></div><button type="button" onClick={onClose} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-control px-3 text-lg font-semibold" aria-label="Close workout editor">×</button></div>
      <form onSubmit={submit} className="mt-7 space-y-7">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,.75fr)]">
          <label className="content-field"><span>Workout Name <span className="text-danger">*</span></span><input name="name" required maxLength={160} value={name} onChange={(event) => setName(event.currentTarget.value)} placeholder="e.g., Morning Power Routine" /></label>
          <div><p className="text-sm font-semibold">Workout Image</p><div className="mt-2 flex flex-wrap items-center gap-4"><div className="grid aspect-video w-36 place-items-center overflow-hidden rounded-xl border border-dashed border-control bg-subtle text-center text-xs text-muted">{imagePreview ? <img src={imagePreview} alt="Workout image preview" className="h-full w-full object-cover" /> : <span>Image preview</span>}</div><label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-control bg-surface px-4 py-3 font-semibold hover:bg-subtle"><input name="workout_image" type="file" accept="image/*" className="sr-only" onChange={(event) => selectImage(event.currentTarget.files?.[0])} />Upload Image</label></div><p className="mt-2 text-sm text-muted">16:9 ratio recommended. The selected file stays in this browser until a separately approved upload workflow exists.</p></div>
        </div>
        <label className="content-field">Description<textarea name="description" rows={4} maxLength={8000} value={description} onChange={(event) => setDescription(event.currentTarget.value)} placeholder="Describe your workout…" /></label>
        <div className="grid gap-6 lg:grid-cols-2"><fieldset><legend className="text-sm font-semibold">Difficulty</legend><div className="mt-2 grid grid-cols-3 gap-2">{(["novice", "intermediate", "advanced"] as const).map((value) => <label key={value} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-center text-sm font-semibold capitalize ${difficulty === value ? "border-foreground bg-action text-on-action" : "border-control bg-surface hover:bg-subtle"}`}><input className="sr-only" type="radio" name="difficulty" value={value} checked={difficulty === value} onChange={() => setDifficulty(value)} />{value}</label>)}</div></fieldset>
          <fieldset><legend className="text-sm font-semibold">Visibility</legend><div className="mt-2 grid gap-2">{([
            ["private", "Private", "Visible only in your authorized library."],
            ["team", "Team", "Visible to the current team through its existing content access."],
          ] as const).map(([value, label, help]) => <label key={value} className={`flex min-h-11 gap-3 rounded-xl border p-3 ${visibility === value ? "border-foreground bg-subtle" : "border-control bg-surface"} ${value === "team" && !canShareWithTeam ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}><input type="radio" name="visibility" value={value} checked={visibility === value} disabled={value === "team" && !canShareWithTeam} onChange={() => setVisibility(value)} /><span><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-muted">{help}</span></span></label>)}</div>{!canShareWithTeam && <p className="mt-2 text-sm text-muted">Assistant role: team sharing remains unavailable here; your existing content permissions are unchanged.</p>}{visibility === "public" && <p className="mt-2 text-sm text-muted">Published master visibility is read-only in this local editor and cannot be created or changed here.</p>}</fieldset></div>
        <section aria-labelledby="exercise-selection-heading"><div><h3 id="exercise-selection-heading" className="text-xl font-semibold">Exercise Selection <span className="text-danger">*</span></h3><p className="mt-1 text-sm text-muted">Search authorized exercises by name, category, or skill. Use + each time you want to add a workout step.</p></div><label className="content-field mt-4"><span className="sr-only">Search exercises by name, category, or skill</span><input ref={searchInput} value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Search exercises by name, category, or skill…" /></label>{search.trim() && <div className="mt-3 grid gap-2 sm:grid-cols-2">{matchingExercises.length ? matchingExercises.map((exercise) => <article key={exercise.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3"><div className="min-w-0"><h4 className="font-semibold">{exercise.name}</h4><p className="truncate text-sm text-muted">{[exercise.category, ...exercise.skills].filter(Boolean).join(" · ") || `${exercise.difficulty} exercise`}</p></div><button type="button" onClick={() => addExercise(exercise)} className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-lg border border-control text-2xl font-normal leading-none hover:bg-subtle" aria-label={`Add ${exercise.name}`}>+</button></article>) : <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted sm:col-span-2">No authorized exercise matches that search.</p>}</div>}</section>
        <section aria-live="polite"><h3 className="text-xl font-semibold">Selected Exercises ({selected.length})</h3>{selectionError && <p role="alert" className="mt-3 text-sm text-danger">{selectionError}</p>}{selected.length ? <ol className="mt-4 space-y-4">{selected.map((item, index) => { const work = splitSeconds(item.durationSeconds), rest = splitSeconds(item.restSeconds); return <li key={item.id} className="rounded-2xl border border-line bg-surface p-4 sm:p-5"><input type="hidden" name={`exercise.${item.id}.duration_seconds`} value={item.durationSeconds} /><input type="hidden" name={`exercise.${item.id}.rest_seconds`} value={item.restSeconds} /><input type="hidden" name={`exercise.${item.id}.off_hand`} value={item.offHand === null ? "" : String(item.offHand)} /><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm font-semibold text-emphasis">Exercise {index + 1}</p><h4 className="mt-1 text-lg font-semibold">{item.name}</h4><p className="mt-1 text-sm text-muted">{[item.category, ...item.skills].filter(Boolean).join(" · ") || "Details unavailable"}</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => move(item.id, -1)} disabled={index === 0} className="min-h-11 rounded-lg border border-control px-3 text-sm font-semibold hover:bg-subtle disabled:opacity-50" aria-label={`Move ${item.name} earlier`}>Move up</button><button type="button" onClick={() => move(item.id, 1)} disabled={index === selected.length - 1} className="min-h-11 rounded-lg border border-control px-3 text-sm font-semibold hover:bg-subtle disabled:opacity-50" aria-label={`Move ${item.name} later`}>Move down</button><button type="button" onClick={() => setSelected((current) => current.filter((selection) => selection.id !== item.id))} className="min-h-11 rounded-lg px-3 text-sm font-semibold text-danger hover:bg-danger-surface">Remove</button></div></div><div className="mt-5 grid gap-4 md:grid-cols-3"><fieldset><legend className="text-sm font-semibold">Duration</legend><div className="mt-2 grid grid-cols-2 gap-2"><label className="content-field"><span className="text-xs text-muted">Minutes</span><input type="number" inputMode="numeric" min={0} name={`exercise.${item.id}.duration_minutes`} value={work.minutes} onChange={(event) => updateSeconds(item.id, "durationSeconds", "minutes", event.currentTarget.value)} /></label><label className="content-field"><span className="text-xs text-muted">Seconds</span><input type="number" inputMode="numeric" min={0} max={59} name={`exercise.${item.id}.duration_remainder_seconds`} value={work.seconds} onChange={(event) => updateSeconds(item.id, "durationSeconds", "seconds", event.currentTarget.value)} /></label></div></fieldset><fieldset><legend className="text-sm font-semibold">Rest</legend><div className="mt-2 grid grid-cols-2 gap-2"><label className="content-field"><span className="text-xs text-muted">Minutes</span><input type="number" inputMode="numeric" min={0} name={`exercise.${item.id}.rest_minutes`} value={rest.minutes} onChange={(event) => updateSeconds(item.id, "restSeconds", "minutes", event.currentTarget.value)} /></label><label className="content-field"><span className="text-xs text-muted">Seconds</span><input type="number" inputMode="numeric" min={0} max={59} name={`exercise.${item.id}.rest_remainder_seconds`} value={rest.seconds} onChange={(event) => updateSeconds(item.id, "restSeconds", "seconds", event.currentTarget.value)} /></label></div></fieldset><label className="content-field">Hand designation<select name={`exercise.${item.id}.hand_designation`} value={item.offHand === null ? "unspecified" : item.offHand ? "off_hand" : "not_off_hand"} onChange={(event) => updateSelection(item.id, { offHand: event.currentTarget.value === "unspecified" ? null : event.currentTarget.value === "off_hand" })}><option value="unspecified">Not specified</option><option value="off_hand">Off hand</option><option value="not_off_hand">No off-hand flag</option></select><span className="text-xs font-normal text-muted">“No off-hand flag” does not infer strong-hand work.</span></label></div></li>; })}</ol> : <div className="mt-4 rounded-2xl border border-dashed border-control p-8 text-center text-muted">No exercises selected. Search and add authorized exercises above.</div>}</section>
        {submissionMessage && <p role="status" className="rounded-xl border border-warning bg-warning-surface p-4 text-sm text-secondary">{submissionMessage}</p>}
        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-6"><button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-control bg-surface px-5 py-3 font-semibold hover:bg-subtle">Cancel</button><button type="submit" className="min-h-11 rounded-xl bg-action px-5 py-3 font-semibold text-on-action hover:bg-action-hover">{editing ? "Save Changes" : "Create Workout"}</button></div>
      </form>
    </div>
  </div>;
}


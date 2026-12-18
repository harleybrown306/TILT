"use client";

import { useState, type ReactNode } from "react";

export default function AthleteLibrarySwitcher({ exercises, workouts }: { exercises: ReactNode; workouts: ReactNode }) {
  const [view, setView] = useState<"exercise" | "workout">("exercise");
  return <>
    <div role="group" aria-label="Choose library" className="my-6 flex flex-wrap gap-3">
      {(["exercise", "workout"] as const).map(value => <button
        key={value} type="button" aria-pressed={view === value}
        className={`inline-flex min-h-11 items-center rounded-xl border border-control px-4 py-3 font-semibold ${view === value ? "bg-action text-on-action" : "bg-surface text-foreground"}`}
        onClick={() => setView(value)}
      >{value === "exercise" ? "Exercise Library" : "Workout Library"}</button>)}
    </div>
    {view === "exercise" ? exercises : workouts}
  </>;
}

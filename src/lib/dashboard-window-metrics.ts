import { shiftDate } from "./team-attendance";
import { aggregateExerciseAdherence, type ExerciseAdherenceInput } from "./exercise-adherence";

export type DashboardRange = "3" | "7" | "30" | "all";
export type DashboardRecord = {
  id: string;
  scheduledDate: string;
  cancelled: boolean;
  completed: boolean;
  prescribedWorkMs: number | null;
  athleteId?: string;
  athleteName?: string;
  exerciseAdherenceInput?: ExerciseAdherenceInput;
};
export function dashboardRange(value: unknown, allTime = true): DashboardRange {
  return value === "3" || value === "7" || value === "30" || (value === "all" && allTime) ? value as DashboardRange : "7";
}
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + "T12:00:00Z")) && new Date(value + "T12:00:00Z").toISOString().slice(0, 10) === value;
export function dashboardWindow(records: readonly DashboardRecord[], today: string, range: DashboardRange) {
  const unique = new Map<string, DashboardRecord>();
  for (const row of records) if (validDate(row.scheduledDate) && row.scheduledDate <= today && !row.cancelled && !unique.has(row.id)) unique.set(row.id, row);
  const from = range === "all" ? [...unique.values()].reduce((earliest, row) => row.scheduledDate < earliest ? row.scheduledDate : earliest, today) : shiftDate(today, 1 - Number(range));
  const rows = [...unique.values()].filter(row => row.scheduledDate >= from);
  const completed = rows.filter(row => row.completed);
  const known = completed.filter(row => typeof row.prescribedWorkMs === "number" && Number.isFinite(row.prescribedWorkMs) && row.prescribedWorkMs >= 0);
  const workMs = known.reduce((sum, row) => sum + row.prescribedWorkMs!, 0);
  const missingMinutes = completed.length - known.length;
  const due = rows.filter(row => row.scheduledDate < today || row.completed);
  const days = Math.round((Date.parse(today + "T12:00:00Z") - Date.parse(from + "T12:00:00Z")) / 86_400_000) + 1;
  const bucketDays = Math.max(1, Math.ceil(days / 12));
  const buckets = Array.from({ length: Math.ceil(days / bucketDays) }, (_, index) => {
    const start = shiftDate(from, index * bucketDays);
    const end = shiftDate(from, Math.min(days - 1, (index + 1) * bucketDays - 1));
    return { start, end, count: completed.filter(row => row.scheduledDate >= start && row.scheduledDate <= end).length };
  });
  const adherence = aggregateExerciseAdherence(completed.map(row => row.exerciseAdherenceInput ?? { result: null, attempt: null, prescription: null }));
  return { from, to: today, rows, completed, due, buckets, workMs, missingMinutes, knownMinutes: completed.length > 0 && known.length === 0 ? null : Math.round(workMs / 60_000), trainingDays: new Set(completed.map(row => row.scheduledDate)).size, adherence };
}

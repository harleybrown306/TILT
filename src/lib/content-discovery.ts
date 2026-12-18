// Owner deferral is a discovery filter, not a database authorization rule.
// Source exports and prescriptions remain unchanged.
export const deferredExerciseSourceId = "68b5a7ff75365880284d1d6c";
export const heldWorkoutSourceIds = new Set(["68afa01410eb2c50ddd1ce0e", "68af9a87dd74d3fc379a8a90"]);
export function discoverableExercise(row: { source_id?: string | null; name: string }) {
  return row.source_id !== deferredExerciseSourceId && row.name.replace(/\s+/g, " ").trim().toLowerCase() !== "three arrows";
}
export function discoverableWorkout(row: { source_id?: string | null; name: string }) {
  return !heldWorkoutSourceIds.has(row.source_id ?? "") && !["Stay Loose, Ya Goose - 6 of 6", "Rock Wit It - 6 of 6"].includes(row.name.replace(/\s+/g, " ").trim());
}
export function humanMinutes(minutes: number) {
  if (!Number.isFinite(minutes) || minutes < 0) return "N/A";
  if (minutes > 0 && minutes < 1) return "<1 min";
  const rounded = Math.round(minutes);
  return rounded < 60 ? `${rounded} min` : `${Math.floor(rounded / 60)} hr${rounded % 60 ? ` ${rounded % 60} min` : ""}`;
}

import { discoverableExercise } from "./content-discovery";
export type ExerciseFields = { name: string; category: string | null; difficulty: "novice" | "intermediate" | "advanced"; instructions: string | null; explanation: string | null; skills: string[]; video_url: string | null; images: string[]; switch_need: boolean; visibility: "private" | "team" };
export function mediaReference(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("Use HTTPS media references without URL credentials.");
  return url.href;
}
export function exerciseFields(data: FormData): ExerciseFields {
  const value = (name: string, max = 8000) => { const raw = data.get(name); if (raw !== null && typeof raw !== "string") throw new Error("Invalid field."); const text = (raw ?? "").trim(); if (text.length > max) throw new Error("A field is too long."); return text; };
  const name = value("name", 160), difficulty = value("difficulty"), visibility = value("visibility");
  const switchValue = value("switch_need");
  if (!name || !discoverableExercise({ name }) || !["novice", "intermediate", "advanced"].includes(difficulty) || !["private", "team"].includes(visibility) || !["", "on"].includes(switchValue)) throw new Error("Enter a valid name, difficulty and visibility. Deferred content cannot be added here.");
  const video = value("video_url", 2048);
  const images = value("images").split(/\r?\n/).map(row => row.trim()).filter(Boolean);
  if (images.length > 8) throw new Error("Use at most eight image references.");
  const skills = [...new Set(value("skills", 1000).split(",").map(row => row.trim()).filter(Boolean))];
  return { name, category: value("category", 100) || null, difficulty: difficulty as ExerciseFields["difficulty"], visibility: visibility as ExerciseFields["visibility"], instructions: value("instructions") || null, explanation: value("explanation") || null, skills, video_url: video ? mediaReference(video) : null, images: images.map(mediaReference), switch_need: switchValue === "on" };
}
export type ExerciseActionState = { status: "idle" | "error" | "saved"; message?: string; href?: string };

// Pure media-reference validation shared by server-rendered discovery/preview.
// Playback stays in the accepted client-only ExerciseVideo adapter.
export function safeExerciseMediaUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

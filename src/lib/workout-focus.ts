// One-use focus intent for the player -> server-confirmed completion replacement.
// Memory only: no athlete information, browser storage, requests or telemetry.
let completionFocus: { sessionId: string; expires: number } | null = null;

export function rememberWorkoutCompletionFocus(sessionId: string, source: HTMLElement | null) {
  completionFocus = source && typeof document !== "undefined" && source.contains(document.activeElement)
    ? { sessionId, expires: Date.now() + 10000 } : null;
}

export function focusWorkoutCompletion(sessionId: string, heading: HTMLElement): boolean {
  const intent = completionFocus;
  if (!intent || intent.sessionId !== sessionId) return true;
  const active = document.activeElement;
  if (Date.now() > intent.expires || active !== document.body) {
    completionFocus = null;
    return true;
  }
  if (heading.closest("[inert]") || heading.getClientRects().length === 0) return false;
  completionFocus = null;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "start" });
  return true;
}

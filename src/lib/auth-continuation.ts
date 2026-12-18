const invitationPattern = /^\/(invite|family-invite|guardian-invite|child-login-invite)\/([A-Za-z0-9_-]{32,256})$/;

/** Limits auth redirects to the small set of routes this lifecycle needs. */
export function safeAuthContinuation(value: string | null | undefined) {
  const invitation = value?.match(invitationPattern);
  if (invitation) return `/${invitation[1]}/${invitation[2]}`;
  return value === "/reset-password" ? "/reset-password" : "/";
}

export function authPath(pathname: "/login" | "/signup" | "/forgot-password", next: string | null | undefined) {
  const destination = safeAuthContinuation(next);
  return destination === "/" ? pathname : `${pathname}?next=${encodeURIComponent(destination)}`;
}

// Password-login navigation only. Callback/recovery continuations above retain
// their existing, narrower contract. Every destination still authorizes itself.
const navigationUuid = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
const navigationPattern = new RegExp(`^(?:/programs(?:/${navigationUuid}(?:/settings)?)?|/teams/${navigationUuid}(?:/(?:roster|assign|schedule|adherence|analytics|groups|plans)|/(?:athletes|groups|plans)/${navigationUuid})?|/training/${navigationUuid}|/training-resume(?:\\?athlete=${navigationUuid})?|/\\?athlete=${navigationUuid})$`);

export function safeNavigationDestination(value: string | null | undefined): string | null {
  return value === "/" || (typeof value === "string" && navigationPattern.test(value)) ? value! : null;
}

export function safeLoginDestination(value: string | null | undefined) {
  return safeNavigationDestination(value) ?? safeAuthContinuation(value);
}

export function navigationLoginPath(value: string) {
  const destination = safeNavigationDestination(value) ?? "/";
  return destination === "/" ? "/login" : `/login?next=${encodeURIComponent(destination)}`;
}

import { isPrivatePage } from "@/lib/private-page";
import { navigationLoginPath } from "@/lib/auth-continuation";

export type PrivacyStatus = "checking" | "ready" | "leaving" | "blocked";
type User = { id: string };
type PrivacyAuth = {
  getUser(): Promise<{ data: { user: User | null }; error?: unknown }>;
  onAuthStateChange(callback: (event: string, session: { user: User } | null) => void): { data: { subscription: { unsubscribe(): void } } };
};

export function lockForSignOut() { window.dispatchEvent(new Event("tilt:privacy-lock")); }
export function recoverFailedSignOut() { window.dispatchEvent(new Event("tilt:privacy-recheck")); }
export function finishSignOut() { window.location.replace("/login"); }

// No credentials or identity are persisted here. This boundary suppresses stale
// presentation; it never substitutes for server admission/authorization checks.
export function installSessionPrivacy(root: HTMLElement, auth: PrivacyAuth, status: (value: PrivacyStatus) => void) {
  let path = window.location.pathname;
  let generation = 0, disposed = false, leaving = false, blocked = false;
  let actor: string | null = null;
  type Verification = { generation: number; actor: string | null };
  let pending: Verification | null = null;
  // Invalidating a generation also detaches its request. A new restoration
  // must never borrow an older promise, including its eventual cleanup.
  const invalidate = () => { generation++; pending = null; };

  const mask = (value: PrivacyStatus = "checking") => {
    root.style.visibility = "hidden";
    root.inert = true;
    root.setAttribute("aria-hidden", "true");
    status(value);
  };
  const reveal = () => {
    root.style.visibility = "";
    root.inert = false;
    root.removeAttribute("aria-hidden");
    status("ready");
  };
  const deny = () => {
    if (disposed || blocked) return;
    blocked = true; invalidate();
    mask("blocked"); // Synchronous mask precedes React subtree disposal.
    window.location.replace(navigationLoginPath(path));
  };
  const changedActor = () => {
    invalidate(); blocked = true; mask("blocked"); window.location.replace("/");
  };
  const validate = () => {
    if (disposed || blocked || leaving || !isPrivatePage(path)) return;
    mask();
    // Deduplicate only within this generation and identity context. The result
    // handler belongs to the request's creation context, never a later caller.
    if (pending && pending.generation === generation && pending.actor === actor) return;
    const request: Verification = { generation, actor };
    pending = request;
    const current = () => !disposed && !blocked && !leaving && pending === request
      && request.generation === generation && request.actor === actor;
    void Promise.resolve().then(() => current() ? auth.getUser() : undefined).then(result => {
      if (!current() || !result) return;
      pending = null;
      const { data, error } = result;
      if (error || !data.user) { deny(); return; }
      if (actor && actor !== data.user.id) {
        changedActor(); return;
      }
      actor = data.user.id;
      // A background document stays masked until it becomes visible again.
      if (document.visibilityState === "visible") reveal();
    }).catch(() => { if (current()) deny(); }).finally(() => {
      if (pending === request) pending = null;
    });
  };
  const conceal = () => { if (isPrivatePage(path)) { invalidate(); mask(); } };
  const restore = () => { if (isPrivatePage(path)) validate(); };
  const history = () => { path = window.location.pathname; if (isPrivatePage(path)) { invalidate(); mask(); validate(); } };
  const visibility = () => { if (document.visibilityState === "hidden") conceal(); else restore(); };
  // Capture also observes descendant input focus/blur. Only window changes
  // should mask the workspace, never ordinary interaction between controls.
  const blur = (event: FocusEvent) => { if (event.target === window) conceal(); };
  const focus = (event: FocusEvent) => {
    // A first click can focus an already verified window. Masking here would
    // make its target inert before the click completes. Actual blur/pagehide/
    // background transitions already conceal; those still need verification.
    if (event.target === window && root.style.visibility === "hidden") restore();
  };
  const lock = () => { if (isPrivatePage(path)) { leaving = true; invalidate(); mask("leaving"); } };
  const recheck = () => { if (!blocked) { leaving = false; invalidate(); validate(); } };

  window.addEventListener("pagehide", conceal, true);
  window.addEventListener("pageshow", restore, true);
  window.addEventListener("popstate", history, true);
  window.addEventListener("blur", blur, true);
  window.addEventListener("focus", focus, true);
  window.addEventListener("tilt:privacy-lock", lock);
  window.addEventListener("tilt:privacy-recheck", recheck);
  document.addEventListener("visibilitychange", visibility, true);
  const { data: { subscription } } = auth.onAuthStateChange((event, session) => {
    // Do not await SDK calls inside its Auth callback/lock.
    if (disposed || blocked || !isPrivatePage(path)) return;
    if (event === "SIGNED_OUT" || (!session && event === "INITIAL_SESSION")) { deny(); return; }
    if (session && !leaving) {
      if (actor && session.user.id !== actor) { changedActor(); return; }
      if (!actor) {
        // Remember the first observed identity even before verification ends.
        // This event cannot authorize visibility; verify in its own context.
        actor = session.user.id; invalidate(); validate();
      }
    }
  });

  return {
    navigate(nextPath: string) {
      path = nextPath; invalidate();
      if (blocked || leaving) return;
      if (isPrivatePage(path)) validate(); else reveal();
    },
    dispose() {
      disposed = true; invalidate();
      subscription.unsubscribe();
      window.removeEventListener("pagehide", conceal, true);
      window.removeEventListener("pageshow", restore, true);
      window.removeEventListener("popstate", history, true);
      window.removeEventListener("blur", blur, true);
      window.removeEventListener("focus", focus, true);
      window.removeEventListener("tilt:privacy-lock", lock);
      window.removeEventListener("tilt:privacy-recheck", recheck);
      document.removeEventListener("visibilitychange", visibility, true);
    },
  };
}

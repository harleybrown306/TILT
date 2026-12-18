import "server-only";

const disabledBetaRoutes = /^\/(?:signup|invite|family-invite|guardian-invite|child-login-invite|admin)(?:\/|$)/;
const disabledAthleteRoutes = /^\/athletes\/(?:new(?:\/|$)|[^/]+\/(?:guardians|child-login)(?:\/|$))/;
const disabledTeamCreation = /^\/teams\/new(?:\/|$)/;

export function limitedBetaEnabled(): boolean {
  return process.env.TILT_LIMITED_BETA === "1";
}

export function isDisabledBetaRoute(pathname: string): boolean {
  let route: string;
  try {
    route = decodeURIComponent(pathname);
  } catch {
    return true;
  }
  return disabledBetaRoutes.test(route)
    || disabledAthleteRoutes.test(route)
    || disabledTeamCreation.test(route);
}

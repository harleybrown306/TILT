export type CoachingRole = "coach" | "assistant_coach";

export type CoachSetupTeam = {
  teamId: string;
  teamName: string;
  role: CoachingRole;
  activeAthleteCount: number | null;
  hasActivePlan: boolean | null;
  hasPublishedTemplate: boolean | null;
};

export type CoachSetupStep = {
  id: "team" | "roster" | "plan" | "assign" | "signals";
  title: string;
  description: string;
  state: "complete" | "next" | "waiting" | "review";
  action?: { label: string; href: string };
};

export function directorSetupAction(isPlatformAdmin: boolean) {
  if (!isPlatformAdmin) return null;

  return {
    label: "Create a team",
    href: "/teams/new",
  };
}

function teamPath(teamId: string) {
  return `/teams/${encodeURIComponent(teamId)}`;
}

export function coachSetupSteps(team: CoachSetupTeam, limitedBeta = false): CoachSetupStep[] {
  const dashboardHref = teamPath(team.teamId);
  const rosterHref = `${dashboardHref}/roster`;
  const plansHref = `${dashboardHref}/plans`;
  const templatesHref = `${plansHref}?view=templates`;
  const assignHref = `${dashboardHref}/assign`;
  const rosterReady = typeof team.activeAthleteCount === "number" && team.activeAthleteCount > 0;
  const rosterUnknown = team.activeAthleteCount === null;
  const planReady = team.hasActivePlan === true;
  const planUnknown = team.hasActivePlan === null;

  return [
    {
      id: "team",
      title: "Open your team workspace",
      description: `You are set up as ${team.role === "assistant_coach" ? "an assistant coach" : "a coach"} for ${team.teamName}.`,
      state: "complete",
      action: { label: "Open team", href: dashboardHref },
    },
    rosterUnknown
      ? {
          id: "roster",
          title: limitedBeta ? "Check the athlete roster" : "Build the athlete roster",
          description: limitedBeta
            ? "We could not confirm the current roster. Check it for approved athletes."
            : "We could not confirm the current roster. Open it to add athletes or create family and staff invitations.",
          state: "review",
          action: { label: "Open roster", href: rosterHref },
        }
      : rosterReady
        ? {
            id: "roster",
            title: limitedBeta ? "Check the athlete roster" : "Build the athlete roster",
            description: `${team.activeAthleteCount} active ${team.activeAthleteCount === 1 ? "athlete is" : "athletes are"} ready to receive training.`,
            state: "complete",
            action: { label: limitedBeta ? "View roster" : "Manage roster", href: rosterHref },
          }
        : {
            id: "roster",
            title: limitedBeta ? "Check the athlete roster" : "Build the athlete roster",
            description: limitedBeta
              ? "Ask your beta enrollment operator to enroll athletes. Approved athletes will appear on the roster."
              : "Add an athlete directly or create a family invitation before assigning training.",
            state: "next",
            action: { label: limitedBeta ? "View roster" : "Add or invite athletes", href: rosterHref },
          },
    planUnknown
      ? {
          id: "plan",
          title: "Choose a training plan",
          description: "We could not confirm whether your coach library has an active plan. Review the plan library before assigning.",
          state: "review",
          action: { label: "Open plan library", href: plansHref },
        }
      : planReady
        ? {
            id: "plan",
            title: "Choose a training plan",
            description: "Your coach library has an active plan that can be assigned to this team.",
            state: "complete",
            action: { label: "Manage plans", href: plansHref },
          }
        : {
            id: "plan",
            title: "Choose a training plan",
            description: team.hasPublishedTemplate
              ? "Copy a TILT template or create a plan, then activate it before assigning."
              : "No active plan is available. Review the plan library; this beta does not include workout authoring, so a usable workout or TILT template must already be available.",
            state: "next",
            action: {
              label: team.hasPublishedTemplate ? "Use a TILT template" : "Review plan library",
              href: team.hasPublishedTemplate ? templatesHref : plansHref,
            },
          },
    rosterReady && planReady
      ? {
          id: "assign",
          title: "Assign the first workout",
          description: "Choose the active plan, select athletes or groups, and confirm the recipients before assigning.",
          state: "next",
          action: { label: "Assign training", href: assignHref },
        }
      : {
          id: "assign",
          title: "Assign the first workout",
          description: rosterUnknown || planUnknown
            ? "Confirm the roster and plan library before assigning training."
            : !rosterReady
              ? limitedBeta ? "Wait for an approved athlete to appear on the roster before assigning training."
                : "Add at least one active athlete before assigning training."
              : "Activate a coach plan before assigning training.",
          state: "waiting",
        },
    {
      id: "signals",
      title: "Review completion and coaching signals",
      description: rosterReady && planReady
        ? "After athletes complete assigned sessions, use the team dashboard to review factual completion and attention signals."
        : "The team dashboard will show factual completion and attention signals after training is assigned and completed.",
      state: "waiting",
      action: { label: "Open coach dashboard", href: dashboardHref },
    },
  ];
}

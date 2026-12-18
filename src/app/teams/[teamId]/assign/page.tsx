import { BrandMasthead } from "@/components/brand-logo";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { readAllRows, resolveRecipientIds, type AssignmentAthlete, type AssignmentGroup } from "@/lib/training-assignment";
import AssignmentForm from "./assignment-form";

type DurableRosterRow = { athlete_id: string; display_name: string; graduation_year: number | null; status: string };
type GroupRow = { id: string; name: string };
type GroupMemberRow = { team_group_id: string; athlete_id: string };
type PlanRow = { id: string; name: string; description: string | null };

export default async function AssignTrainingPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership, error: membershipError } = await supabase
    .from("team_memberships")
    .select("role")
    .eq("team_id", teamId)
    .eq("user_id", user.id)
    .single();
  if (membershipError || !membership ||
      !["coach", "assistant_coach"].includes(membership.role)) redirect("/");

  const { data: team, error: teamError } = await supabase
    .from("teams")
    .select("id, name")
    .eq("id", teamId)
    .single();
  if (teamError || !team) notFound();

  let assignmentData: {
    plans: PlanRow[];
    athletes: AssignmentAthlete[];
    groups: AssignmentGroup[];
    defaultStartDate: string;
  } | null = null;
  try {
    const [plans, groups, durableRoster] = await Promise.all([
      readAllRows<PlanRow>((from, to) => supabase
        .from("training_plans")
        .select("id, name, description")
        .eq("status", "active")
        .eq("kind", "coach")
        .eq("visibility", "private")
        .eq("owner_user_id", user.id)
        .order("name")
        .order("id")
        .range(from, to)),
      readAllRows<GroupRow>((from, to) => supabase
        .from("team_groups")
        .select("id, name")
        .eq("team_id", team.id)
        .order("name")
        .order("id")
        .range(from, to)),
      (async () => {
        const { data, error } = await supabase.rpc("list_my_team_rostered_athlete_identities", { p_team_id: team.id });
        if (error) throw new Error("Unable to load team athletes.");
        return (data ?? []) as DurableRosterRow[];
      })(),
    ]);

    const members = groups.length ? await readAllRows<GroupMemberRow>((from, to) => supabase
      .from("team_group_memberships")
      .select("team_group_id, athlete_id")
      .in("team_group_id", groups.map((group) => group.id))
      .order("id")
      .range(from, to)) : [];
    // Recipients are canonical durable athletes. Legacy groups still map only
    // through same-UUID members until their own membership cutover.
    const athletes = durableRoster.flatMap((athlete) =>
      athlete.status === "active" ? [{ athleteId: athlete.athlete_id, name: athlete.display_name }] : []
    ).sort((a, b) => a.name.localeCompare(b.name) || a.athleteId.localeCompare(b.athleteId));
    const memberIdsByGroup = new Map<string, string[]>();
    for (const member of members) {
      const ids = memberIdsByGroup.get(member.team_group_id) ?? [];
      ids.push(member.athlete_id);
      memberIdsByGroup.set(member.team_group_id, ids);
    }
    const teamAthleteIds = athletes.map((athlete) => athlete.athleteId);

    const dateParts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(new Date());
    const datePart = (type: string) => dateParts.find((part) => part.type === type)?.value;
    const today = `${datePart("year")}-${datePart("month")}-${datePart("day")}`;

    assignmentData = {
      plans,
      athletes,
      groups: groups.map((group) => ({
        ...group,
        athleteIds: resolveRecipientIds([], memberIdsByGroup.get(group.id) ?? [], teamAthleteIds),
      })),
      defaultStartDate: today,
    };
  } catch {
    assignmentData = null;
  }

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-5xl"><BrandMasthead />
        <Link href={`/teams/${team.id}`} className="text-sm font-medium text-emphasis hover:text-emphasis">
          ← Back to team dashboard
        </Link>
        <header className="my-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">{team.name}</p>
          <h1 className="mt-2 text-4xl font-bold">Assign Training</h1>
          <p className="mt-3 text-muted">Choose an active plan from your coach library and select groups or athletes on {team.name}.</p>
        </header>
        {assignmentData ? <AssignmentForm teamId={team.id} {...assignmentData} /> : (
          <div role="alert" className="rounded-2xl border border-danger bg-surface p-6 text-danger">
            <p>Unable to load training plans or recipients. Reload this page before assigning training.</p>
            <Link href={`/teams/${team.id}/plans`} className="mt-4 inline-block font-semibold text-emphasis hover:text-emphasis">Review training plans →</Link>
          </div>
        )}
      </div>
    </main>
  );
}

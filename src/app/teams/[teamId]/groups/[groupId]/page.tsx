import { BrandMasthead } from "@/components/brand-logo";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createOperationalReference, logOperationalFailure } from "@/lib/operational-log";
import {
  addAthleteToGroup,
  removeAthleteFromGroup,
} from "./actions";

type PageProps = {
  params: Promise<{
    teamId: string;
    groupId: string;
  }>;
};

type AthleteMembership = { athlete_id: string; display_name: string; status: string };

type GroupMembership = {
  athlete_id: string;
};

export default async function TeamGroupPage({
  params,
}: PageProps) {
  const { teamId, groupId } = await params;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: membership } = await supabase
    .from("team_memberships")
    .select("role")
    .eq("team_id", teamId)
    .eq("user_id", user.id)
    .single();

  if (
    !membership ||
    !["coach", "assistant_coach"].includes(membership.role)
  ) {
    redirect("/");
  }

  const { data: team, error: teamError } = await supabase
    .from("teams")
    .select("id, name")
    .eq("id", teamId)
    .single();

  if (teamError || !team) {
    notFound();
  }

  const { data: group, error: groupError } = await supabase
    .from("team_groups")
    .select("id, name, description, category")
    .eq("id", groupId)
    .eq("team_id", teamId)
    .single();

  if (groupError || !group) {
    notFound();
  }

  const { data: athletes, error: athletesError } = await supabase.rpc(
    "list_my_team_rostered_athlete_identities",
    { p_team_id: teamId },
  );

  if (athletesError) {
    logOperationalFailure({
      reference: createOperationalReference(),
      surface: "team_group_detail_load",
      code: "team_group_athletes_load_failed",
    });
  }

  const { data: groupMemberships, error: groupMembershipError } =
    await supabase
      .from("team_group_memberships")
      .select("athlete_id")
      .eq("team_group_id", groupId);

  if (groupMembershipError) {
    logOperationalFailure({
      reference: createOperationalReference(),
      surface: "team_group_detail_load",
      code: "team_group_memberships_load_failed",
    });
  }

  const groupMemberIds = new Set(
    ((groupMemberships ?? []) as GroupMembership[]).map(
      (item) => item.athlete_id
    )
  );

  const athleteRows = ((athletes ?? []) as AthleteMembership[])
    .filter((athlete) => athlete.status === "active");

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-5xl"><BrandMasthead />
        <Link
          href={`/teams/${teamId}/groups`}
          className="text-sm font-medium text-emphasis hover:text-emphasis"
        >
          ← Back to Groups
        </Link>

        <header className="mt-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-emphasis">
            {group.category ?? "custom"}
          </p>

          <h1 className="mt-2 text-4xl font-bold">
            {group.name}
          </h1>

          {group.description && (
            <p className="mt-3 text-muted">
              {group.description}
            </p>
          )}

          <p className="mt-2 text-sm text-muted">
            {team.name}
          </p>
        </header>

        <section className="mt-10">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold">
                Athletes
              </h2>

              <p className="mt-1 text-sm text-muted">
                Manage which athletes belong to this group.
              </p>
            </div>

            <div className="rounded-full bg-subtle px-4 py-2 text-sm text-secondary">
              {groupMemberIds.size}{" "}
              {groupMemberIds.size === 1
                ? "athlete"
                : "athletes"}
            </div>
          </div>

          {athleteRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-control bg-surface p-10 text-center">
              <p className="font-semibold">
                No athletes on this team
              </p>

              <p className="mt-2 text-sm text-muted">
                Add athletes to the team roster before managing group membership.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {athleteRows.map((athlete) => {
                const isMember = groupMemberIds.has(athlete.athlete_id);

                return (
                  <div
                    key={athlete.athlete_id}
                    className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-semibold">
                        {athlete.display_name}
                      </p>

                      <p className="mt-1 text-sm text-muted">
                        {isMember
                          ? "Currently in this group"
                          : "Not in this group"}
                      </p>
                    </div>

                    {isMember ? (
                      <form action={removeAthleteFromGroup}>
                        <input
                          type="hidden"
                          name="teamId"
                          value={teamId}
                        />

                        <input
                          type="hidden"
                          name="groupId"
                          value={groupId}
                        />

                        <input
                          type="hidden"
                          name="athleteId"
                          value={athlete.athlete_id}
                        />

                        <button
                          type="submit"
                          className="rounded-xl border border-danger bg-danger-surface px-4 py-2 text-sm font-semibold text-danger transition hover:bg-danger-surface"
                        >
                          Remove from group
                        </button>
                      </form>
                    ) : (
                      <form action={addAthleteToGroup}>
                        <input
                          type="hidden"
                          name="teamId"
                          value={teamId}
                        />

                        <input
                          type="hidden"
                          name="groupId"
                          value={groupId}
                        />

                        <input
                          type="hidden"
                          name="athleteId"
                          value={athlete.athlete_id}
                        />

                        <button
                          type="submit"
                          className="rounded-xl bg-action px-4 py-2 text-sm font-semibold text-on-action transition hover:bg-action-hover"
                        >
                          Add to group
                        </button>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

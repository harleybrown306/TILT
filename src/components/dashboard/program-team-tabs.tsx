import type { ProgramTeam } from "@/lib/program-team-workspace";
export default function ProgramTeamTabs({ programId, section, teams, selected }: { programId: string; section: string; teams: ProgramTeam[]; selected?: string }) {
  const path=`/programs/${encodeURIComponent(programId)}${section === "Dashboard" ? "" : "/"+section.toLowerCase()}`;
  return <nav aria-label="Program team tabs" className="flex flex-wrap gap-2 border-b border-line bg-surface p-4">{teams.map(team=><a key={team.id} href={`${path}?team=${encodeURIComponent(team.id)}`} aria-current={selected===team.id?"page":undefined} className={`inline-flex min-h-11 items-center rounded-t-xl border border-control px-5 py-3 font-semibold ${selected===team.id?"bg-action text-on-action":"bg-surface text-foreground"}`}>{team.name}</a>)}</nav>;
}

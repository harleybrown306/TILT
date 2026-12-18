import { Fragment } from "react";
import { notFound, redirect } from "next/navigation";
import { loadNavigationProgram, loadProgramTeamLinks } from "@/lib/program-navigation-server";
import { loadProgramStaffTeams } from "@/lib/program-team-workspace";
import ProgramTeamTabs from "./program-team-tabs";
import TeamDashboardPage from "./team-dashboard-page";
import RosterPage from "@/app/teams/[teamId]/roster/page";
import TrainingPage from "@/app/teams/[teamId]/training/page";
import SchedulePage from "./team-schedule-page";
export default async function ProgramWorkspace({ programId, section, query = {} }: { programId: string; section: "Dashboard" | "Roster" | "Schedule" | "Training"; query?: Record<string,string|string[]|undefined> }) {
  const path=`/programs/${programId}${section === "Dashboard" ? "" : "/"+section.toLowerCase()}`;
  const { supabase, program, user } = await loadNavigationProgram(programId,path);
  const links=await loadProgramTeamLinks(supabase,programId);
  const teams=await loadProgramStaffTeams(supabase,user.id,links);
  const requested=query.team;
  // Invalid/revoked explicit selections never fall back to another team's data.
  if (requested !== undefined && (typeof requested !== "string" || !teams.some(team=>team.id===requested))) notFound();
  if (requested === undefined && teams.length) redirect(path+"?team="+encodeURIComponent(teams[0].id));
  const selected=teams.find(team=>team.id===requested);
  const scalar=(key:string)=>typeof query[key]==="string"?query[key] as string:undefined;
  const params=Promise.resolve({teamId:selected?.id??""});
  let content;
  if(selected){
    if(section === "Dashboard") content=await TeamDashboardPage({params,navigationPath:path,selectedTeam:selected.id,searchParams:Promise.resolve({range:scalar("range")})});
    else if(section === "Roster") content=await RosterPage({params});
    else if(section === "Training") content=await TrainingPage({params});
    else content=await SchedulePage({params,navigationPath:path,selectedTeam:selected.id,searchParams:Promise.resolve({athlete:scalar("athlete"),status:scalar("status"),from:scalar("from"),to:scalar("to"),date:scalar("date"),view:scalar("view")})});
  }
  return <><div className="px-6 pt-6"><p className="mb-3 text-sm text-muted">{program.program_name} · Program director</p><ProgramTeamTabs programId={programId} section={section} teams={teams} selected={selected?.id} />{section === "Roster"&&<div className="flex flex-wrap gap-3 py-3" aria-label="Unavailable team operations">{["Add Team","Add athletes via .CSV","Delete Team"].map(label=><button key={label} type="button" disabled className="min-h-11 rounded-xl border border-control px-4 text-muted">{label}</button>)}<p className="w-full text-sm text-muted">Enrollment and team deletion remain unavailable. No data is submitted.</p></div>}</div>{selected?<Fragment key={selected.id}>{content}</Fragment>:<main className="min-h-screen bg-background px-6 py-10"><div className="mx-auto max-w-5xl"><h1 className="text-3xl font-bold">{section}</h1><p className="mt-5 text-muted">No linked teams with current coaching access are available. Program membership alone does not grant roster, training, schedule or athlete-history access. Contact the beta owner to review your existing team authority.</p><p className="mt-3 text-muted">No team data or actions have been enabled for this account here.</p></div></main>}</>;
}

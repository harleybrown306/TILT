import ProgramWorkspace from "@/components/dashboard/program-workspace";
export default async function Page({ params, searchParams }: { params: Promise<{ programId: string }>; searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const { programId } = await params;
  return <ProgramWorkspace programId={programId} section="Dashboard" query={await searchParams} />;
}

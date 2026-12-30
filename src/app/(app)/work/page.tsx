import { redirect } from "next/navigation";
import { WorkRegister } from "@/components/work/register";
import { requireMember } from "@/lib/session";
import { workOrgs } from "@/lib/work";

export const metadata = { title: "Activities & workers" };
export default async function WorkPage({ searchParams }: { searchParams: Promise<{ from?: string; worker?: string; view?: string; lot?: string }> }) {
  const member = await requireMember();
  if (!workOrgs.includes(member.organization.type)) redirect("/dashboard");
  return <WorkRegister user={member} query={await searchParams} />;
}

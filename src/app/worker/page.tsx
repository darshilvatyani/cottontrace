import { redirect } from "next/navigation";
import { WorkerSignOut } from "@/components/work/access";
import { WorkRegister } from "@/components/work/register";
import { LanguageToggle } from "@/components/i18n-provider";
import { Logo } from "@/components/stage-icon";
import { requireWorkMember } from "@/lib/session";

export const metadata = { title: "My work" };
export default async function WorkerPage({ searchParams }: { searchParams: Promise<{ view?: string; lot?: string }> }) {
  const member = await requireWorkMember();
  if (member.role !== "WORKER") redirect("/dashboard");
  return <main className="mx-auto min-h-screen max-w-3xl px-4 py-6 sm:px-8">
    <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2"><Logo size={30} /><strong>CottonTrace</strong></div>
      <div className="flex items-center gap-3"><LanguageToggle /><WorkerSignOut /></div>
    </header>
    <WorkRegister user={member} query={await searchParams} />
  </main>;
}

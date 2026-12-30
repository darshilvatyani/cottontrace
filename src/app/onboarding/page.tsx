import { WorkerInvite } from "@/components/work/access";
import { PUBLIC_JOIN } from "@/lib/domain";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Logo } from "@/components/stage-icon";
import { LanguageToggle } from "@/components/i18n-provider";
import { getT } from "@/lib/i18n-server";
import { OnboardingForm } from "./onboarding-form";

export const metadata = { title: "Set up your organisation" };

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.organizationId) redirect("/dashboard");
  const { t } = await getT();
  const orgs = await prisma.organization.findMany({
    where: PUBLIC_JOIN,
    select: { id: true, name: true, type: true, city: true },
    orderBy: { name: "asc" },
  });
  return (
    <div className="grain min-h-screen px-5 py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Logo size={32} /> <span className="font-display text-xl">CottonTrace</span>
          </div>
          <LanguageToggle />
        </div>
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-madder">{t("onb.step")}</div>
        <h1 className="mt-2 font-display text-5xl tracking-tight">{t("onb.title", { name: user.name.split(" ")[0] })}</h1>
        <p className="mt-3 max-w-2xl text-ink-2">{t("onb.intro")}</p>
        <WorkerInvite />
        <OnboardingForm orgs={orgs} />
      </div>
    </div>
  );
}
